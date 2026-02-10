/**
 * Rizz.AI - Backend Server (Clerk + Stripe Edition)
 *
 * Your AI-powered dating conversation coach for Instagram DMs.
 * Helps shy & underconfident users craft perfect replies.
 *
 * Auth:     Clerk (social logins, session management)
 * Payments: Stripe (subscriptions, checkout, webhooks)
 * AI:       Groq (fast LLM inference)
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { clerkMiddleware } = require("@clerk/express");
const {
  generateReplyHandler,
  iceBreakersHandler,
  coachHandler,
  bioHandler,
  tipsHandler,
  personalitiesHandler,
} = require("./routes/generateReply");
const authRoutes = require("./routes/auth");
const paymentRoutes = require("./routes/payments");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

// ═══════════════════════════════════════
// Middleware
// ═══════════════════════════════════════
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Clerk middleware — attaches auth info to every request
app.use(clerkMiddleware());

// Stripe webhook needs RAW body (must be before express.json())
app.use("/payments/webhook", express.raw({ type: "application/json" }));

// JSON parsing for all other routes
app.use(express.json());

// ═══════════════════════════════════════
// Health Check
// ═══════════════════════════════════════
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    app: "Rizz.AI — Dating Conversation Coach",
    version: "3.1.0",
    auth: "Clerk",
    features: [
      "reply-suggestions",
      "ice-breakers",
      "conversation-coach",
      "bio-generator",
      "confidence-tips",
      "clerk-auth",
      "stripe-payments",
    ],
    timestamp: new Date().toISOString(),
  });
});

// ═══════════════════════════════════════
// AI Dating Features (public — no auth needed for extension)
// ═══════════════════════════════════════
app.post("/generate-reply", generateReplyHandler);
app.post("/ice-breakers", iceBreakersHandler);
app.post("/coach", coachHandler);
app.post("/generate-bio", bioHandler);
app.get("/tips", tipsHandler);
app.get("/personalities", personalitiesHandler);

// ═══════════════════════════════════════
// Auth & Payments (protected by Clerk)
// ═══════════════════════════════════════
app.use("/auth", authRoutes);
app.use("/payments", paymentRoutes);

// ═══════════════════════════════════════
// Pricing Info (public)
// ═══════════════════════════════════════
app.get("/pricing", (req, res) => {
  res.json({
    plans: {
      free: {
        name: "Starter",
        price: 0,
        tagline: "Dip your toes in",
        features: [
          "5 AI reply suggestions per day",
          "3 personality modes (Warm Up, Smooth, Chill)",
          "Confidence tips",
          "Basic conversation analysis",
        ],
      },
      pro: {
        name: "Rizz Pro",
        monthlyPrice: 9,
        yearlyPrice: 5,
        tagline: "Level up your dating game",
        features: [
          "Unlimited AI reply suggestions",
          "All 8 personality modes including Rizz & Flirty",
          "Ice breaker generator",
          "Full conversation coaching",
          "Profile bio generator",
          "Priority support",
        ],
      },
      ultimate: {
        name: "Rizz Ultimate",
        monthlyPrice: 19,
        yearlyPrice: 12,
        tagline: "Main character energy",
        features: [
          "Everything in Pro",
          "Custom personality training",
          "Advanced conversation analytics",
          "Red/green flag detection",
          "Multi-platform support (coming soon)",
          "1-on-1 dating coach sessions (coming soon)",
        ],
      },
    },
  });
});

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║          💕 Rizz.AI — Dating Coach v3.1.0            ║
╠═══════════════════════════════════════════════════════╣
║  🚀 Server: http://localhost:${PORT}                    ║
║                                                       ║
║  🤖 AI Endpoints:                                     ║
║     POST /generate-reply   → Reply suggestions        ║
║     POST /ice-breakers     → First message ideas      ║
║     POST /coach            → Conversation analysis    ║
║     POST /generate-bio     → Profile bio generator    ║
║     GET  /tips             → Confidence tips          ║
║     GET  /personalities    → Available modes          ║
║                                                       ║
║  👤 Auth: Clerk (social logins + sessions)            ║
║     GET  /auth/me          → User profile             ║
║                                                       ║
║  💳 Payments: Stripe                                  ║
║     POST /payments/create-checkout-session             ║
║     POST /payments/webhook (Stripe events)             ║
║     GET  /payments/subscription-status                 ║
╚═══════════════════════════════════════════════════════╝
  `);
});
