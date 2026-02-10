/**
 * Rizz.AI — Stripe Payment Routes
 *
 * Full Stripe integration for:
 * - Checkout sessions (subscribe to Pro/Ultimate)
 * - Webhooks (handle subscription lifecycle events)
 * - Customer portal (manage billing)
 * - Subscription status
 *
 * Supports both TEST mode and LIVE mode via .env configuration.
 */
const express = require("express");
const router = express.Router();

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

// Import shared auth utilities
const { authenticateToken, users } = require("./auth");

// ═══════════════════════════════════════
// Price ID mapping (set in Stripe Dashboard → Products)
// ═══════════════════════════════════════
const PRICE_IDS = {
  pro_monthly: process.env.STRIPE_PRO_MONTHLY_PRICE_ID,
  pro_yearly: process.env.STRIPE_PRO_YEARLY_PRICE_ID,
  ultimate_monthly: process.env.STRIPE_ULTIMATE_MONTHLY_PRICE_ID,
  ultimate_yearly: process.env.STRIPE_ULTIMATE_YEARLY_PRICE_ID,
};

// Reverse lookup: price ID → plan name
function getPlanFromPriceId(priceId) {
  for (const [key, id] of Object.entries(PRICE_IDS)) {
    if (id === priceId) {
      return key.startsWith("pro") ? "pro" : "ultimate";
    }
  }
  return "free";
}

// ═══════════════════════════════════════
// POST /payments/create-checkout-session
// Create a Stripe Checkout session for subscription
// ═══════════════════════════════════════
router.post("/create-checkout-session", authenticateToken, async (req, res) => {
  try {
    const { plan = "pro", billing = "monthly" } = req.body;

    // Validate plan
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

    // ── Demo mode (no Stripe key configured) ──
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

    // Get or create Stripe customer
    let customerId = req.user.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: req.user.email,
        name: req.user.name,
        metadata: {
          userId: req.user.id,
          app: "rizz-ai",
        },
      });
      customerId = customer.id;

      // Save Stripe customer ID to user
      const user = users.get(req.user.id);
      if (user) {
        user.stripeCustomerId = customerId;
        users.set(req.user.id, user);
      }
    }

    // Create Checkout Session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `${FRONTEND_URL}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${FRONTEND_URL}/index.html#pricing`,
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      subscription_data: {
        trial_period_days: 7,
        metadata: {
          userId: req.user.id,
          plan: plan,
        },
      },
      metadata: {
        userId: req.user.id,
        plan: plan,
        billing: billing,
      },
    });

    res.json({
      checkoutUrl: session.url,
      sessionId: session.id,
    });
  } catch (error) {
    console.error("Checkout error:", error.message);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

// ═══════════════════════════════════════
// POST /payments/webhook
// Handle Stripe webhook events
// NOTE: This route needs raw body (configured in server.js)
// ═══════════════════════════════════════
router.post("/webhook", async (req, res) => {
  if (!stripe) {
    return res.json({ received: true, mode: "demo" });
  }

  const sig = req.headers["stripe-signature"];
  let event;

  try {
    // Verify webhook signature
    if (STRIPE_WEBHOOK_SECRET) {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        STRIPE_WEBHOOK_SECRET,
      );
    } else {
      // Without webhook secret, parse body directly (not recommended for production)
      console.warn(
        "⚠️  No STRIPE_WEBHOOK_SECRET set — skipping signature verification",
      );
      event = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    }
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).json({ error: `Webhook Error: ${err.message}` });
  }

  console.log(`📦 Stripe event: ${event.type}`);

  // Handle the event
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
        await handlePaymentSuccess(event.data.object);
        break;

      case "invoice.payment_failed":
        await handlePaymentFailed(event.data.object);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  } catch (err) {
    console.error(`Error handling ${event.type}:`, err.message);
  }

  res.json({ received: true });
});

// ═══════════════════════════════════════
// Webhook Event Handlers
// ═══════════════════════════════════════

async function handleCheckoutComplete(session) {
  const userId = session.metadata?.userId;
  const plan = session.metadata?.plan || "pro";

  console.log(`✅ Checkout complete for user ${userId}, plan: ${plan}`);

  if (userId) {
    const user = users.get(userId);
    if (user) {
      user.plan = plan;
      user.stripeSubscriptionId = session.subscription;
      user.stripeCustomerId = session.customer;
      user.upgradedAt = new Date().toISOString();
      users.set(userId, user);
      console.log(`🎉 User ${userId} upgraded to ${plan}`);
    }
  }
}

async function handleSubscriptionUpdate(subscription) {
  const userId = subscription.metadata?.userId;
  const status = subscription.status;

  console.log(`🔄 Subscription update: ${subscription.id}, status: ${status}`);

  if (userId) {
    const user = users.get(userId);
    if (user) {
      if (status === "active" || status === "trialing") {
        // Keep current plan
        user.subscriptionStatus = status;
      } else if (status === "past_due") {
        user.subscriptionStatus = "past_due";
        // Grace period — still allow access
      } else if (status === "canceled" || status === "unpaid") {
        user.plan = "free";
        user.stripeSubscriptionId = null;
        user.subscriptionStatus = "canceled";
      }
      user.cancelAtPeriodEnd = subscription.cancel_at_period_end;
      users.set(userId, user);
    }
  }
}

async function handleSubscriptionCancelled(subscription) {
  const userId = subscription.metadata?.userId;

  console.log(`❌ Subscription cancelled: ${subscription.id}`);

  if (userId) {
    const user = users.get(userId);
    if (user) {
      user.plan = "free";
      user.stripeSubscriptionId = null;
      user.subscriptionStatus = "canceled";
      user.cancelledAt = new Date().toISOString();
      users.set(userId, user);
      console.log(`👤 User ${userId} downgraded to free`);
    }
  }
}

async function handlePaymentSuccess(invoice) {
  console.log(
    `💰 Payment succeeded: ${invoice.id}, amount: $${(invoice.amount_paid / 100).toFixed(2)}`,
  );
}

async function handlePaymentFailed(invoice) {
  const customerId = invoice.customer;
  console.log(`⚠️  Payment failed for customer ${customerId}: ${invoice.id}`);

  // Find user by Stripe customer ID
  for (const [userId, user] of users.entries()) {
    if (user.stripeCustomerId === customerId) {
      user.subscriptionStatus = "payment_failed";
      users.set(userId, user);
      console.log(
        `⚠️  User ${userId} payment failed — still has access during grace period`,
      );
      break;
    }
  }
}

// ═══════════════════════════════════════
// POST /payments/create-portal-session
// Let users manage their subscription (upgrade, cancel, update payment)
// ═══════════════════════════════════════
router.post("/create-portal-session", authenticateToken, async (req, res) => {
  try {
    if (!stripe) {
      return res.json({
        mode: "demo",
        message:
          "Stripe not configured. In production, this would open the Stripe Customer Portal.",
        portalUrl: null,
      });
    }

    if (!req.user.stripeCustomerId) {
      return res
        .status(400)
        .json({
          error: "No billing account found. Subscribe to a plan first.",
        });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: req.user.stripeCustomerId,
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
// Get current subscription details
// ═══════════════════════════════════════
router.get("/subscription-status", authenticateToken, async (req, res) => {
  try {
    const user = req.user;

    // No subscription
    if (!user.stripeSubscriptionId || !stripe) {
      return res.json({
        status: user.plan === "free" ? "no_subscription" : "active",
        plan: user.plan,
        planName:
          user.plan === "pro"
            ? "Rizz Pro"
            : user.plan === "ultimate"
              ? "Rizz Ultimate"
              : "Starter",
        nextBillingDate: null,
        cancelAtPeriodEnd: false,
        trialEnd: user.trialEndsAt || null,
      });
    }

    // Fetch from Stripe
    const subscription = await stripe.subscriptions.retrieve(
      user.stripeSubscriptionId,
    );

    res.json({
      status: subscription.status,
      plan: user.plan,
      planName:
        user.plan === "pro"
          ? "Rizz Pro"
          : user.plan === "ultimate"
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
    console.error("Subscription status error:", error.message);
    res.status(500).json({ error: "Could not fetch subscription status" });
  }
});

// ═══════════════════════════════════════
// POST /payments/cancel
// Cancel subscription at end of billing period
// ═══════════════════════════════════════
router.post("/cancel", authenticateToken, async (req, res) => {
  try {
    if (!stripe) {
      return res.json({
        mode: "demo",
        message: "Subscription would be cancelled at end of billing period.",
      });
    }

    if (!req.user.stripeSubscriptionId) {
      return res
        .status(400)
        .json({ error: "No active subscription to cancel." });
    }

    // Cancel at period end (user keeps access until billing period ends)
    const subscription = await stripe.subscriptions.update(
      req.user.stripeSubscriptionId,
      {
        cancel_at_period_end: true,
      },
    );

    const user = users.get(req.user.id);
    if (user) {
      user.cancelAtPeriodEnd = true;
      users.set(req.user.id, user);
    }

    res.json({
      message:
        "Your subscription will be cancelled at the end of the current billing period.",
      cancelAt: new Date(subscription.current_period_end * 1000).toISOString(),
      status: "cancel_scheduled",
    });
  } catch (error) {
    console.error("Cancel error:", error.message);
    res.status(500).json({ error: "Could not cancel subscription" });
  }
});

// ═══════════════════════════════════════
// POST /payments/resume
// Resume a cancelled subscription before period ends
// ═══════════════════════════════════════
router.post("/resume", authenticateToken, async (req, res) => {
  try {
    if (!stripe) {
      return res.json({
        mode: "demo",
        message: "Subscription would be resumed.",
      });
    }

    if (!req.user.stripeSubscriptionId) {
      return res.status(400).json({ error: "No subscription to resume." });
    }

    const subscription = await stripe.subscriptions.update(
      req.user.stripeSubscriptionId,
      {
        cancel_at_period_end: false,
      },
    );

    const user = users.get(req.user.id);
    if (user) {
      user.cancelAtPeriodEnd = false;
      users.set(req.user.id, user);
    }

    res.json({
      message: "Your subscription has been resumed! 💕",
      status: subscription.status,
    });
  } catch (error) {
    console.error("Resume error:", error.message);
    res.status(500).json({ error: "Could not resume subscription" });
  }
});

module.exports = router;
