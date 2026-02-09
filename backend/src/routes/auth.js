/**
 * Authentication Routes
 * Handles user signup, login, and token management
 */
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");

// In-memory user store (replace with database in production)
const users = new Map();
const usageTracker = new Map();

// JWT Secret (use environment variable in production)
const JWT_SECRET =
  process.env.JWT_SECRET || "your-super-secret-jwt-key-change-in-production";

// Plan configurations
const PLANS = {
  free: {
    dailyLimit: 5,
    personalities: ["neutral", "professional", "short"],
    name: "Free",
  },
  pro: {
    dailyLimit: Infinity,
    personalities: [
      "neutral",
      "flirty",
      "confident",
      "funny",
      "professional",
      "emotional",
      "short",
    ],
    name: "Pro",
  },
  business: {
    dailyLimit: Infinity,
    personalities: [
      "neutral",
      "flirty",
      "confident",
      "funny",
      "professional",
      "emotional",
      "short",
    ],
    name: "Business",
    teamMembers: 5,
  },
};

/**
 * POST /auth/signup
 * Create a new user account
 */
router.post("/signup", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Validation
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
      createdAt: new Date().toISOString(),
      trialEndsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7-day trial
    };

    users.set(userId, user);

    // Initialize usage tracking
    usageTracker.set(userId, {
      date: new Date().toDateString(),
      count: 0,
    });

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: "30d",
    });

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user;
    res.status(201).json({
      message: "Account created successfully",
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /auth/login
 * Authenticate user and return token
 */
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // Find user
    const user = Array.from(users.values()).find((u) => u.email === email);
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: "30d",
    });

    // Return user data (without password)
    const { password: _, ...userWithoutPassword } = user;
    res.json({
      message: "Login successful",
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /auth/me
 * Get current user profile
 */
router.get("/me", authenticateToken, (req, res) => {
  const { password: _, ...userWithoutPassword } = req.user;

  // Get usage info
  const usage = usageTracker.get(req.user.id) || {
    date: new Date().toDateString(),
    count: 0,
  };
  const plan = PLANS[req.user.plan] || PLANS.free;

  res.json({
    user: userWithoutPassword,
    usage: {
      today: usage.count,
      limit: plan.dailyLimit,
      remaining:
        plan.dailyLimit === Infinity
          ? "unlimited"
          : Math.max(0, plan.dailyLimit - usage.count),
    },
    plan: {
      name: plan.name,
      personalities: plan.personalities,
    },
  });
});

/**
 * POST /auth/check-usage
 * Check if user can make a request (for the extension)
 */
router.post("/check-usage", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const plan = PLANS[req.user.plan] || PLANS.free;
  const today = new Date().toDateString();

  // Get or initialize usage
  let usage = usageTracker.get(userId);
  if (!usage || usage.date !== today) {
    usage = { date: today, count: 0 };
    usageTracker.set(userId, usage);
  }

  // Check limit
  const canRequest = usage.count < plan.dailyLimit;
  const remaining =
    plan.dailyLimit === Infinity
      ? "unlimited"
      : Math.max(0, plan.dailyLimit - usage.count);

  res.json({
    allowed: canRequest,
    usage: {
      today: usage.count,
      limit: plan.dailyLimit === Infinity ? "unlimited" : plan.dailyLimit,
      remaining,
    },
    plan: req.user.plan,
  });
});

/**
 * POST /auth/increment-usage
 * Increment usage counter after successful request
 */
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

/**
 * POST /auth/upgrade
 * Upgrade user plan (placeholder for Stripe integration)
 */
router.post("/upgrade", authenticateToken, (req, res) => {
  const { plan } = req.body;

  if (!["pro", "business"].includes(plan)) {
    return res.status(400).json({ error: "Invalid plan" });
  }

  // Update user plan
  const user = users.get(req.user.id);
  if (user) {
    user.plan = plan;
    user.upgradedAt = new Date().toISOString();
    users.set(req.user.id, user);
  }

  res.json({
    message: `Upgraded to ${plan} successfully!`,
    newPlan: plan,
  });
});

/**
 * Middleware: Verify JWT Token
 */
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

// Export both router and middleware
module.exports = router;
module.exports.authenticateToken = authenticateToken;
module.exports.usageTracker = usageTracker;
module.exports.PLANS = PLANS;
