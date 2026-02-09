/**
 * Validation Utilities
 *
 * Contains helper functions for validating API request data
 */

/**
 * Validates the generate-reply request body
 * @param {Array} conversation - The conversation array
 * @param {string} personality - The personality type
 * @param {Array} validPersonalities - List of valid personality types
 * @returns {string|null} Error message or null if valid
 */
function validateRequest(conversation, personality, validPersonalities) {
  // Check if conversation exists and is an array
  if (!conversation) {
    return "Missing required field: conversation";
  }

  if (!Array.isArray(conversation)) {
    return "conversation must be an array";
  }

  // Check for empty conversation
  if (conversation.length === 0) {
    return "conversation array cannot be empty";
  }

  // Validate each message in the conversation
  for (let i = 0; i < conversation.length; i++) {
    const msg = conversation[i];

    if (!msg || typeof msg !== "object") {
      return `conversation[${i}] must be an object`;
    }

    if (!msg.role) {
      return `conversation[${i}] is missing required field: role`;
    }

    if (!["user", "me"].includes(msg.role)) {
      return `conversation[${i}].role must be either "user" or "me"`;
    }

    if (!msg.content || typeof msg.content !== "string") {
      return `conversation[${i}].content must be a non-empty string`;
    }

    if (msg.content.trim().length === 0) {
      return `conversation[${i}].content cannot be empty`;
    }
  }

  // Validate personality
  if (personality && !validPersonalities.includes(personality)) {
    return `Invalid personality. Must be one of: ${validPersonalities.join(", ")}`;
  }

  return null; // No errors
}

module.exports = { validateRequest };
