/**
 * Rizz.AI — Stripe Payment Routes (Clerk Edition)
 *
 * Uses Clerk's requireAuth() for authentication.
 * Links Stripe customers to Clerk user IDs.
 */
const express = require("express");
const router = express.Router();
const { requireAuth, getAuth, clerkClient } = require("@clerk/express");

// ═══════════════════════════════════════
// Stripe Initialization
// ═══════════════════════════════════════
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5500";

let stripe = null;
if (
  STRIPE_SECRET_KEY &&
  STRIPE_SECRET_KEY !== "sk_test_your_stripe_secret_key"
) {
  stripe = require("stripe")(STRIPE_SECRET_KEY);
  console.log(
    "💳 Stripe initialized in",
    STRIPE_SECRET_KEY.startsWith("sk_live") ? "LIVE" : "TEST",
    "mode",
  );
} else {
  console.log(
    "⚠️  Stripe not configured — using demo mode. Add STRIPE_SECRET_KEY to .env",
  );
}

// Import user profile store from auth
const { userProfiles, getOrCreateProfile } = require("./auth");

// ═══════════════════════════════════════
// Price ID mapping
// ═══════════════════════════════════════
const PRICE_IDS = {
  pro_monthly: process.env.STRIPE_PRO_MONTHLY_PRICE_ID,
  pro_yearly: process.env.STRIPE_PRO_YEARLY_PRICE_ID,
  ultimate_monthly: process.env.STRIPE_ULTIMATE_MONTHLY_PRICE_ID,
  ultimate_yearly: process.env.STRIPE_ULTIMATE_YEARLY_PRICE_ID,
};

// ═══════════════════════════════════════
// POST /payments/create-checkout-session
// ═══════════════════════════════════════
router.post("/create-checkout-session", requireAuth(), async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { plan = "pro", billing = "monthly" } = req.body;

    if (!["pro", "ultimate"].includes(plan)) {
      return res
        .status(400)
        .json({ error: "Invalid plan. Choose 'pro' or 'ultimate'." });
    }
    if (!["monthly", "yearly"].includes(billing)) {
      return res
        .status(400)
        .json({ error: "Invalid billing. Choose 'monthly' or 'yearly'." });
    }

    const priceKey = `${plan}_${billing}`;
    const priceId = PRICE_IDS[priceKey];

    // ── Demo mode ──
    if (!stripe) {
      return res.json({
        mode: "demo",
        message: "Stripe is not configured yet. Here's what would happen:",
        plan,
        billing,
        priceKey,
        expectedPriceId: priceId || "Not set — add to .env",
        setupInstructions: {
          step1: "Create a Stripe account at https://stripe.com",
          step2: "Go to Dashboard → Developers → API keys",
          step3: "Copy Secret Key and add as STRIPE_SECRET_KEY in .env",
          step4: "Go to Dashboard → Products → Create products:",
          products: [
            {
              name: "Rizz Pro Monthly",
              price: "$9/month",
              envVar: "STRIPE_PRO_MONTHLY_PRICE_ID",
            },
            {
              name: "Rizz Pro Yearly",
              price: "$5/month ($60/year)",
              envVar: "STRIPE_PRO_YEARLY_PRICE_ID",
            },
            {
              name: "Rizz Ultimate Monthly",
              price: "$19/month",
              envVar: "STRIPE_ULTIMATE_MONTHLY_PRICE_ID",
            },
            {
              name: "Rizz Ultimate Yearly",
              price: "$12/month ($144/year)",
              envVar: "STRIPE_ULTIMATE_YEARLY_PRICE_ID",
            },
          ],
          step5: "Copy each Price ID from Stripe and add to .env",
          step6: "Set up webhook endpoint: POST /payments/webhook",
          step7: "Restart the server",
        },
      });
    }

    // ── Live Stripe mode ──
    if (!priceId) {
      return res.status(400).json({
        error: `Price ID not configured for ${priceKey}. Add STRIPE_${plan.toUpperCase()}_${billing.toUpperCase()}_PRICE_ID to .env`,
      });
    }

    // Get Clerk user info for Stripe customer
    const clerkUser = await clerkClient.users.getUser(userId);
    const profile = getOrCreateProfile(userId);

    // Get or create Stripe customer
    let customerId = profile.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: clerkUser.emailAddresses?.[0]?.emailAddress,
        name: `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim(),
        metadata: {
          clerkUserId: userId,
          app: "rizz-ai",
        },
      });
      customerId = customer.id;
      profile.stripeCustomerId = customerId;
      userProfiles.set(userId, profile);
    }

    // Create Checkout Session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "subscription",
      success_url: `${FRONTEND_URL}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${FRONTEND_URL}/index.html#pricing`,
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      subscription_data: {
        trial_period_days: 7,
        metadata: { clerkUserId: userId, plan },
      },
      metadata: { clerkUserId: userId, plan, billing },
    });

    res.json({ checkoutUrl: session.url, sessionId: session.id });
  } catch (error) {
    console.error("Checkout error:", error.message);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

// ═══════════════════════════════════════
// POST /payments/webhook
// Handle Stripe webhook events (no auth — Stripe sends these)
// ═══════════════════════════════════════
router.post("/webhook", async (req, res) => {
  if (!stripe) {
    return res.json({ received: true, mode: "demo" });
  }

  const sig = req.headers["stripe-signature"];
  let event;

  try {
    if (STRIPE_WEBHOOK_SECRET) {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        STRIPE_WEBHOOK_SECRET,
      );
    } else {
      console.warn(
        "⚠️  No STRIPE_WEBHOOK_SECRET — skipping signature verification",
      );
      event = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    }
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).json({ error: `Webhook Error: ${err.message}` });
  }

  console.log(`📦 Stripe event: ${event.type}`);

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutComplete(event.data.object);
        break;
      case "customer.subscription.created":
      case "customer.subscription.updated":
        await handleSubscriptionUpdate(event.data.object);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionCancelled(event.data.object);
        break;
      case "invoice.payment_succeeded":
        console.log(
          `💰 Payment succeeded: $${(event.data.object.amount_paid / 100).toFixed(2)}`,
        );
        break;
      case "invoice.payment_failed":
        await handlePaymentFailed(event.data.object);
        break;
      default:
        console.log(`Unhandled event: ${event.type}`);
    }
  } catch (err) {
    console.error(`Error handling ${event.type}:`, err.message);
  }

  res.json({ received: true });
});

// ── Webhook Handlers ──

async function handleCheckoutComplete(session) {
  const clerkUserId = session.metadata?.clerkUserId;
  const plan = session.metadata?.plan || "pro";

  console.log(`✅ Checkout complete: user=${clerkUserId}, plan=${plan}`);

  if (clerkUserId) {
    const profile = getOrCreateProfile(clerkUserId);
    profile.plan = plan;
    profile.stripeSubscriptionId = session.subscription;
    profile.stripeCustomerId = session.customer;
    profile.subscriptionStatus = "active";
    profile.upgradedAt = new Date().toISOString();
    userProfiles.set(clerkUserId, profile);
    console.log(`🎉 User ${clerkUserId} upgraded to ${plan}`);
  }
}

async function handleSubscriptionUpdate(subscription) {
  const clerkUserId = subscription.metadata?.clerkUserId;
  const status = subscription.status;

  if (clerkUserId) {
    const profile = getOrCreateProfile(clerkUserId);
    profile.subscriptionStatus = status;
    profile.cancelAtPeriodEnd = subscription.cancel_at_period_end;

    if (status === "canceled" || status === "unpaid") {
      profile.plan = "free";
      profile.stripeSubscriptionId = null;
    }
    userProfiles.set(clerkUserId, profile);
  }
}

async function handleSubscriptionCancelled(subscription) {
  const clerkUserId = subscription.metadata?.clerkUserId;

  if (clerkUserId) {
    const profile = getOrCreateProfile(clerkUserId);
    profile.plan = "free";
    profile.stripeSubscriptionId = null;
    profile.subscriptionStatus = "canceled";
    userProfiles.set(clerkUserId, profile);
    console.log(`❌ User ${clerkUserId} downgraded to free`);
  }
}

async function handlePaymentFailed(invoice) {
  const customerId = invoice.customer;
  for (const [userId, profile] of userProfiles.entries()) {
    if (profile.stripeCustomerId === customerId) {
      profile.subscriptionStatus = "payment_failed";
      userProfiles.set(userId, profile);
      console.log(`⚠️  Payment failed for user ${userId}`);
      break;
    }
  }
}

// ═══════════════════════════════════════
// POST /payments/create-portal-session
// ═══════════════════════════════════════
router.post("/create-portal-session", requireAuth(), async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const profile = getOrCreateProfile(userId);

    if (!stripe) {
      return res.json({
        mode: "demo",
        message: "Stripe not configured.",
        portalUrl: null,
      });
    }

    if (!profile.stripeCustomerId) {
      return res
        .status(400)
        .json({
          error: "No billing account found. Subscribe to a plan first.",
        });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: profile.stripeCustomerId,
      return_url: `${FRONTEND_URL}/dashboard.html`,
    });

    res.json({ portalUrl: session.url });
  } catch (error) {
    console.error("Portal error:", error.message);
    res.status(500).json({ error: "Could not create billing portal session" });
  }
});

// ═══════════════════════════════════════
// GET /payments/subscription-status
// ═══════════════════════════════════════
router.get("/subscription-status", requireAuth(), async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const profile = getOrCreateProfile(userId);

    if (!profile.stripeSubscriptionId || !stripe) {
      return res.json({
        status: profile.plan === "free" ? "no_subscription" : "active",
        plan: profile.plan,
        planName:
          profile.plan === "pro"
            ? "Rizz Pro"
            : profile.plan === "ultimate"
              ? "Rizz Ultimate"
              : "Starter",
        nextBillingDate: null,
        cancelAtPeriodEnd: false,
      });
    }

    const subscription = await stripe.subscriptions.retrieve(
      profile.stripeSubscriptionId,
    );

    res.json({
      status: subscription.status,
      plan: profile.plan,
      planName:
        profile.plan === "pro"
          ? "Rizz Pro"
          : profile.plan === "ultimate"
            ? "Rizz Ultimate"
            : "Starter",
      currentPeriodEnd: new Date(
        subscription.current_period_end * 1000,
      ).toISOString(),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
      trialEnd: subscription.trial_end
        ? new Date(subscription.trial_end * 1000).toISOString()
        : null,
      amount: subscription.items.data[0]?.price?.unit_amount
        ? (subscription.items.data[0].price.unit_amount / 100).toFixed(2)
        : null,
      currency: subscription.items.data[0]?.price?.currency || "usd",
      interval: subscription.items.data[0]?.price?.recurring?.interval || null,
    });
  } catch (error) {
    console.error("Status error:", error.message);
    res.status(500).json({ error: "Could not fetch subscription status" });
  }
});

// ═══════════════════════════════════════
// POST /payments/cancel
// ═══════════════════════════════════════
router.post("/cancel", requireAuth(), async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const profile = getOrCreateProfile(userId);

    if (!stripe)
      return res.json({ mode: "demo", message: "Would cancel subscription." });
    if (!profile.stripeSubscriptionId) {
      return res
        .status(400)
        .json({ error: "No active subscription to cancel." });
    }

    const subscription = await stripe.subscriptions.update(
      profile.stripeSubscriptionId,
      {
        cancel_at_period_end: true,
      },
    );

    profile.cancelAtPeriodEnd = true;
    userProfiles.set(userId, profile);

    res.json({
      message: "Subscription will be cancelled at end of billing period.",
      cancelAt: new Date(subscription.current_period_end * 1000).toISOString(),
    });
  } catch (error) {
    console.error("Cancel error:", error.message);
    res.status(500).json({ error: "Could not cancel subscription" });
  }
});

// ═══════════════════════════════════════
// POST /payments/resume
// ═══════════════════════════════════════
router.post("/resume", requireAuth(), async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const profile = getOrCreateProfile(userId);

    if (!stripe)
      return res.json({ mode: "demo", message: "Would resume subscription." });
    if (!profile.stripeSubscriptionId) {
      return res.status(400).json({ error: "No subscription to resume." });
    }

    await stripe.subscriptions.update(profile.stripeSubscriptionId, {
      cancel_at_period_end: false,
    });

    profile.cancelAtPeriodEnd = false;
    userProfiles.set(userId, profile);

    res.json({ message: "Subscription resumed! 💕" });
  } catch (error) {
    console.error("Resume error:", error.message);
    res.status(500).json({ error: "Could not resume subscription" });
  }
});

module.exports = router;
