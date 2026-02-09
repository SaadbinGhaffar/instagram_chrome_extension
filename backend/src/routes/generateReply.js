/**
 * Generate Reply Route Handler
 *
 * Handles POST /generate-reply requests
 * Validates input, calls AI service, and returns formatted responses
 */

const { generateReplies } = require("../services/aiService");
const { validateRequest } = require("../utils/validators");

/**
 * Valid personality types for reply generation
 */
const VALID_PERSONALITIES = [
  "neutral",
  "flirty",
  "confident",
  "funny",
  "professional",
  "emotional",
  "short",
];

/**
 * Main handler for generate-reply endpoint
 */
async function generateReplyHandler(req, res, next) {
  try {
    const { conversation, personality = "neutral" } = req.body;

    // Validate request body
    const validationError = validateRequest(
      conversation,
      personality,
      VALID_PERSONALITIES,
    );
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    // Limit conversation to last 10 messages for context
    const limitedConversation = conversation.slice(-10);

    // Generate replies using AI service
    const replies = await generateReplies(limitedConversation, personality);

    // Return formatted response
    return res.json({ replies });
  } catch (error) {
    next(error);
  }
}

module.exports = { generateReplyHandler };
