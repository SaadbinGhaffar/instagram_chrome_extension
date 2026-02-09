/**
 * Stripe Payment Routes
 * Handles subscription creation, webhooks, and billing
 */
const express = require("express");
const router = express.Router();

// Stripe will be initialized with the API key
// const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Price IDs (create these in your Stripe dashboard)
const PRICE_IDS = {
  pro_monthly: process.env.STRIPE_PRO_MONTHLY_PRICE_ID || "price_pro_monthly",
  pro_yearly: process.env.STRIPE_PRO_YEARLY_PRICE_ID || "price_pro_yearly",
  business_monthly:
    process.env.STRIPE_BUSINESS_MONTHLY_PRICE_ID || "price_business_monthly",
  business_yearly:
    process.env.STRIPE_BUSINESS_YEARLY_PRICE_ID || "price_business_yearly",
};

/**
 * POST /payments/create-checkout-session
 * Create a Stripe Checkout session for subscription
 */
router.post("/create-checkout-session", async (req, res) => {
  try {
    const { plan, billing } = req.body;
    const priceKey = `${plan}_${billing}`;
    const priceId = PRICE_IDS[priceKey];

    if (!priceId) {
      return res.status(400).json({ error: "Invalid plan or billing cycle" });
    }

    // Placeholder response - implement with real Stripe
    res.json({
      message: "Stripe integration ready",
      checkoutUrl: `https://checkout.stripe.com/placeholder?plan=${plan}&billing=${billing}`,
      instructions: [
        "1. Create a Stripe account at stripe.com",
        "2. Get your API keys from the Stripe dashboard",
        "3. Add STRIPE_SECRET_KEY to your .env file",
        "4. Create products and prices in Stripe dashboard",
        "5. Add the price IDs to your .env file",
      ],
    });

    /* 
    // REAL STRIPE IMPLEMENTATION:
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${process.env.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/pricing`,
      customer_email: req.user?.email,
      metadata: {
        userId: req.user?.id,
        plan: plan,
      },
    });

    res.json({ checkoutUrl: session.url });
    */
  } catch (error) {
    console.error("Stripe error:", error);
    res.status(500).json({ error: "Payment processing error" });
  }
});

/**
 * POST /payments/webhook
 * Handle Stripe webhooks for subscription events
 */
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    try {
      // Placeholder - implement with real Stripe
      res.json({ received: true });

      /*
    // REAL STRIPE WEBHOOK IMPLEMENTATION:
    const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);

    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object;
        // Upgrade user's plan
        await handleSuccessfulPayment(session);
        break;
        
      case 'customer.subscription.updated':
        const subscription = event.data.object;
        // Update subscription status
        await handleSubscriptionUpdate(subscription);
        break;
        
      case 'customer.subscription.deleted':
        const cancelledSub = event.data.object;
        // Downgrade user to free
        await handleSubscriptionCancellation(cancelledSub);
        break;
        
      case 'invoice.payment_failed':
        const invoice = event.data.object;
        // Handle failed payment
        await handleFailedPayment(invoice);
        break;
    }

    res.json({ received: true });
    */
    } catch (error) {
      console.error("Webhook error:", error);
      res.status(400).json({ error: "Webhook error" });
    }
  },
);

/**
 * POST /payments/create-portal-session
 * Create a Stripe Customer Portal session for managing subscription
 */
router.post("/create-portal-session", async (req, res) => {
  try {
    // Placeholder response
    res.json({
      message: "Customer portal ready",
      portalUrl: "https://billing.stripe.com/placeholder",
    });

    /*
    // REAL STRIPE PORTAL IMPLEMENTATION:
    const session = await stripe.billingPortal.sessions.create({
      customer: req.user.stripeCustomerId,
      return_url: `${process.env.FRONTEND_URL}/dashboard`,
    });

    res.json({ portalUrl: session.url });
    */
  } catch (error) {
    console.error("Portal error:", error);
    res.status(500).json({ error: "Could not create portal session" });
  }
});

/**
 * GET /payments/subscription-status
 * Get current subscription status
 */
router.get("/subscription-status", async (req, res) => {
  try {
    // Placeholder response
    res.json({
      status: "active",
      plan: "free",
      nextBillingDate: null,
      cancelAtPeriodEnd: false,
    });

    /*
    // REAL STRIPE STATUS CHECK:
    if (!req.user.stripeSubscriptionId) {
      return res.json({ status: 'no_subscription', plan: 'free' });
    }

    const subscription = await stripe.subscriptions.retrieve(req.user.stripeSubscriptionId);
    
    res.json({
      status: subscription.status,
      plan: req.user.plan,
      nextBillingDate: new Date(subscription.current_period_end * 1000),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    });
    */
  } catch (error) {
    console.error("Status error:", error);
    res.status(500).json({ error: "Could not fetch subscription status" });
  }
});

module.exports = router;
