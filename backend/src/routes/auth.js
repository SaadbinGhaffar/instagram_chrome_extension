/**
 * Rizz.AI — Authentication Routes (Clerk Edition)
 *
 * Uses Clerk for user authentication and session management.
 * This file handles:
 * - User profile (fetched from Clerk)
 * - Usage tracking (daily limits per plan)
 * - Plan management (linked to Stripe subscriptions)
 *
 * Clerk handles all the actual auth (signup, login, social logins, sessions).
 * We just verify the Clerk JWT on protected routes.
 */
const express = require("express");
const router = express.Router();
const { requireAuth, getAuth, clerkClient } = require("@clerk/express");

// ═══════════════════════════════════════
// In-memory stores (replace with DB in production)
// ═══════════════════════════════════════
const userProfiles = new Map(); // clerkUserId → { plan, stripeCustomerId, ... }
const usageTracker = new Map(); // clerkUserId → { date, count }

// ═══════════════════════════════════════
// Plan Configurations — Dating Edition
// ═══════════════════════════════════════
const PLANS = {
  free: {
    name: "Starter",
    dailyLimit: 5,
    personalities: ["warmup", "smooth", "chill"],
    features: ["reply-suggestions", "confidence-tips"],
  },
  pro: {
    name: "Rizz Pro",
    dailyLimit: Infinity,
    personalities: [
      "warmup",
      "smooth",
      "chill",
      "flirty",
      "bold",
      "witty",
      "deep",
      "rizz",
    ],
    features: [
      "reply-suggestions",
      "confidence-tips",
      "ice-breakers",
      "conversation-coach",
      "bio-generator",
      "priority-speed",
    ],
  },
  ultimate: {
    name: "Rizz Ultimate",
    dailyLimit: Infinity,
    personalities: [
      "warmup",
      "smooth",
      "chill",
      "flirty",
      "bold",
      "witty",
      "deep",
      "rizz",
    ],
    features: [
      "reply-suggestions",
      "confidence-tips",
      "ice-breakers",
      "conversation-coach",
      "bio-generator",
      "priority-speed",
      "custom-personality",
      "advanced-analytics",
      "flag-detection",
    ],
  },
};

// ═══════════════════════════════════════
// Helper: Get or initialize user profile in our store
// ═══════════════════════════════════════
function getOrCreateProfile(clerkUserId) {
  if (!userProfiles.has(clerkUserId)) {
    userProfiles.set(clerkUserId, {
      clerkUserId,
      plan: "free",
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      subscriptionStatus: null,
      cancelAtPeriodEnd: false,
      createdAt: new Date().toISOString(),
    });
  }
  return userProfiles.get(clerkUserId);
}

// ═══════════════════════════════════════
// GET /auth/me — Current user profile
// Protected by Clerk requireAuth()
// ═══════════════════════════════════════
router.get("/me", requireAuth(), async (req, res) => {
  try {
    const { userId } = getAuth(req);

    // Get Clerk user info
    const clerkUser = await clerkClient.users.getUser(userId);

    // Get or create our internal profile
    const profile = getOrCreateProfile(userId);

    // Get usage
    const usage = usageTracker.get(userId) || {
      date: new Date().toDateString(),
      count: 0,
    };
    const plan = PLANS[profile.plan] || PLANS.free;

    res.json({
      user: {
        id: userId,
        name:
          `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() ||
          "Rizz User",
        email: clerkUser.emailAddresses?.[0]?.emailAddress || null,
        imageUrl: clerkUser.imageUrl || null,
        plan: profile.plan,
        stripeCustomerId: profile.stripeCustomerId,
        subscriptionStatus: profile.subscriptionStatus,
        cancelAtPeriodEnd: profile.cancelAtPeriodEnd,
        createdAt: profile.createdAt,
      },
      usage: {
        today: usage.count,
        limit: plan.dailyLimit === Infinity ? "unlimited" : plan.dailyLimit,
        remaining:
          plan.dailyLimit === Infinity
            ? "unlimited"
            : Math.max(0, plan.dailyLimit - usage.count),
      },
      plan: {
        id: profile.plan,
        name: plan.name,
        personalities: plan.personalities,
        features: plan.features,
      },
    });
  } catch (error) {
    console.error("Error fetching user:", error.message);
    res.status(500).json({ error: "Could not fetch user profile" });
  }
});

// ═══════════════════════════════════════
// POST /auth/check-usage — Can user make a request?
// ═══════════════════════════════════════
router.post("/check-usage", requireAuth(), (req, res) => {
  const { userId } = getAuth(req);
  const profile = getOrCreateProfile(userId);
  const plan = PLANS[profile.plan] || PLANS.free;
  const today = new Date().toDateString();

  let usage = usageTracker.get(userId);
  if (!usage || usage.date !== today) {
    usage = { date: today, count: 0 };
    usageTracker.set(userId, usage);
  }

  res.json({
    allowed: usage.count < plan.dailyLimit,
    usage: {
      today: usage.count,
      limit: plan.dailyLimit === Infinity ? "unlimited" : plan.dailyLimit,
      remaining:
        plan.dailyLimit === Infinity
          ? "unlimited"
          : Math.max(0, plan.dailyLimit - usage.count),
    },
    plan: profile.plan,
  });
});

// ═══════════════════════════════════════
// POST /auth/increment-usage — Increment usage after request
// ═══════════════════════════════════════
router.post("/increment-usage", requireAuth(), (req, res) => {
  const { userId } = getAuth(req);
  const today = new Date().toDateString();

  let usage = usageTracker.get(userId);
  if (!usage || usage.date !== today) {
    usage = { date: today, count: 0 };
  }

  usage.count += 1;
  usageTracker.set(userId, usage);

  res.json({ success: true, newCount: usage.count });
});

// ═══════════════════════════════════════
// Exports
// ═══════════════════════════════════════
module.exports = router;
module.exports.userProfiles = userProfiles;
module.exports.usageTracker = usageTracker;
module.exports.PLANS = PLANS;
module.exports.getOrCreateProfile = getOrCreateProfile;
