/**
 * Instagram AI Copilot - Backend Server
 *
 * This server handles AI reply generation requests from the Chrome extension.
 * It uses Groq API with llama3-70b-8192 model for generating conversational replies.
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { generateReplyHandler } = require("./routes/generateReply");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(
  cors({
    origin: "*", // Allow all origins for extension compatibility
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Instagram AI Copilot API is running",
    timestamp: new Date().toISOString(),
  });
});

// Main API endpoint
app.post("/generate-reply", generateReplyHandler);

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// Start server
app.listen(PORT, () => {
  console.log(
    `🚀 Instagram AI Copilot Backend running on http://localhost:${PORT}`,
  );
  console.log(`📡 Health check: http://localhost:${PORT}/health`);
  console.log(
    `🤖 Generate reply: POST http://localhost:${PORT}/generate-reply`,
  );
});
