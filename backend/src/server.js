/**
 * Instagram AI Copilot - Backend Server
 *
 * This server handles AI reply generation requests from the Chrome extension.
 * It uses Groq API with llama3 model for generating conversational replies.
 *
 * Features:
 * - AI Reply Generation
 * - User Authentication (JWT)
 * - Usage Tracking & Rate Limiting
 * - Stripe Payment Integration (ready)
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { generateReplyHandler } = require("./routes/generateReply");
const authRoutes = require("./routes/auth");
const paymentRoutes = require("./routes/payments");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(
  cors({
    origin: "*", // Allow all origins for extension compatibility
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Instagram AI Copilot API is running",
    version: "2.0.0",
    features: ["ai-replies", "authentication", "usage-tracking", "payments"],
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.post("/generate-reply", generateReplyHandler);
app.use("/auth", authRoutes);
app.use("/payments", paymentRoutes);

// Pricing info endpoint (public)
app.get("/pricing", (req, res) => {
  res.json({
    plans: {
      free: {
        name: "Free",
        price: 0,
        features: [
          "5 AI suggestions per day",
          "3 personality modes",
          "Basic context analysis",
        ],
      },
      pro: {
        name: "Pro",
        monthlyPrice: 9,
        yearlyPrice: 5,
        features: [
          "Unlimited AI suggestions",
          "All 7 personality modes",
          "Advanced context analysis",
          "Priority support",
          "Early access to new features",
        ],
      },
      business: {
        name: "Business",
        monthlyPrice: 29,
        yearlyPrice: 19,
        features: [
          "Everything in Pro",
          "Up to 5 team members",
          "Custom personality training",
          "Analytics dashboard",
          "Dedicated support",
        ],
      },
    },
  });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║       Instagram AI Copilot Backend v2.0.0             ║
╠═══════════════════════════════════════════════════════╣
║  🚀 Server running on http://localhost:${PORT}           ║
║                                                       ║
║  📡 Endpoints:                                        ║
║     GET  /health          - Health check              ║
║     POST /generate-reply  - Generate AI replies       ║
║     POST /auth/signup     - Create account            ║
║     POST /auth/login      - User login                ║
║     GET  /auth/me         - Get user profile          ║
║     GET  /pricing         - Get pricing info          ║
║                                                       ║
║  💳 Payment endpoints ready for Stripe integration   ║
╚═══════════════════════════════════════════════════════╝
  `);
});
