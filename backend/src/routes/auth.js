/**
 * Rizz.AI — Authentication Routes
 * Handles user signup, login, token management, and usage tracking
 */
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");

// ═══════════════════════════════════════
// In-memory stores (replace with DB in production)
// ═══════════════════════════════════════
const users = new Map();
const usageTracker = new Map();

const JWT_SECRET =
  process.env.JWT_SECRET || "rizz-ai-secret-change-in-production";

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
// POST /auth/signup
// ═══════════════════════════════════════
router.post("/signup", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ error: "Name, email, and password are required" });
    }

    if (password.length < 8) {
      return res
        .status(400)
        .json({ error: "Password must be at least 8 characters" });
    }

    // Check if user exists
    const existingUser = Array.from(users.values()).find(
      (u) => u.email === email,
    );
    if (existingUser) {
      return res
        .status(400)
        .json({ error: "An account with this email already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const userId = uuidv4();
    const user = {
      id: userId,
      name,
      email,
      password: hashedPassword,
      plan: "free",
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      createdAt: new Date().toISOString(),
      trialEndsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };

    users.set(userId, user);

    // Initialize usage tracking
    usageTracker.set(userId, { date: new Date().toDateString(), count: 0 });

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: "30d",
    });

    const { password: _, ...safeUser } = user;
    res.status(201).json({
      message: "Welcome to Rizz.AI! 💕",
      token,
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
});

// ═══════════════════════════════════════
// POST /auth/login
// ═══════════════════════════════════════
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = Array.from(users.values()).find((u) => u.email === email);
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: "30d",
    });

    const { password: _, ...safeUser } = user;
    res.json({ message: "Welcome back! 💕", token, user: safeUser });
  } catch (error) {
    next(error);
  }
});

// ═══════════════════════════════════════
// GET /auth/me — Current user profile
// ═══════════════════════════════════════
router.get("/me", authenticateToken, (req, res) => {
  const { password: _, ...safeUser } = req.user;

  const usage = usageTracker.get(req.user.id) || {
    date: new Date().toDateString(),
    count: 0,
  };
  const plan = PLANS[req.user.plan] || PLANS.free;

  res.json({
    user: safeUser,
    usage: {
      today: usage.count,
      limit: plan.dailyLimit === Infinity ? "unlimited" : plan.dailyLimit,
      remaining:
        plan.dailyLimit === Infinity
          ? "unlimited"
          : Math.max(0, plan.dailyLimit - usage.count),
    },
    plan: {
      id: req.user.plan,
      name: plan.name,
      personalities: plan.personalities,
      features: plan.features,
    },
  });
});

// ═══════════════════════════════════════
// POST /auth/check-usage
// ═══════════════════════════════════════
router.post("/check-usage", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const plan = PLANS[req.user.plan] || PLANS.free;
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
    plan: req.user.plan,
  });
});

// ═══════════════════════════════════════
// POST /auth/increment-usage
// ═══════════════════════════════════════
router.post("/increment-usage", authenticateToken, (req, res) => {
  const userId = req.user.id;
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
// JWT Middleware
// ═══════════════════════════════════════
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = users.get(decoded.userId);

    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ error: "Invalid or expired token" });
  }
}

// Export router, middleware, and shared stores
module.exports = router;
module.exports.authenticateToken = authenticateToken;
module.exports.users = users;
module.exports.usageTracker = usageTracker;
module.exports.PLANS = PLANS;
