/**
 * Error Handler Middleware
 *
 * Centralized error handling for the Express application
 */

/**
 * Global error handler middleware
 */
function errorHandler(err, req, res, next) {
  console.error("Error:", err.message);
  console.error("Stack:", err.stack);

  // Handle specific error types
  if (err.name === "SyntaxError" && err.status === 400) {
    return res.status(400).json({
      error: "Invalid JSON in request body",
    });
  }

  // Handle Groq API errors
  if (err.message?.includes("API") || err.message?.includes("GROQ")) {
    return res.status(503).json({
      error: "AI service temporarily unavailable. Please try again.",
      details: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }

  // Handle validation errors
  if (err.message?.includes("Invalid") || err.message?.includes("Missing")) {
    return res.status(400).json({
      error: err.message,
    });
  }

  // Default server error
  return res.status(500).json({
    error: "An unexpected error occurred",
    details: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
}

module.exports = { errorHandler };
