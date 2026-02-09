/**
 * AI Service Module
 *
 * Handles all AI-related operations including:
 * - Building prompts for conversation context
 * - Calling Groq API (or OpenAI in future)
 * - Parsing and validating AI responses
 *
 * To switch from Groq to OpenAI:
 * 1. Install openai package: npm install openai
 * 2. Set OPENAI_API_KEY in .env
 * 3. Change AI_PROVIDER to 'openai' in .env
 * 4. Uncomment OpenAI client initialization below
 */

const Groq = require("groq-sdk");
// const OpenAI = require('openai'); // Uncomment for OpenAI

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Uncomment for OpenAI
// const openai = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY
// });

/**
 * Personality-specific prompt modifiers - Highly refined for excellent quality
 */
const PERSONALITY_PROMPTS = {
  neutral: `STYLE: Warm, genuine, naturally engaging - like texting a good friend.
    KEY BEHAVIORS:
    • Balance sharing about yourself WITH showing interest in them
    • Use casual language: "haha", "honestly", "ngl", "tbh"
    • Ask follow-up questions that show you actually read what they said
    • Share relatable experiences or opinions
    • Keep it conversational, not interview-style`,

  flirty: `STYLE: Playfully charming with natural chemistry - confident but not creepy.
    KEY BEHAVIORS:
    • Tease them lightly about something they said
    • Give genuine, specific compliments (not generic "you're beautiful")
    • Create inside jokes or callbacks to earlier messages
    • Use playful challenges: "bet you can't..." or "prove it"
    • Build tension with anticipation: "we should..." or "I have an idea..."
    • Be slightly mysterious - don't give everything away`,

  confident: `STYLE: Self-assured, magnetic, unbothered - like you have options.
    KEY BEHAVIORS:
    • Make statements, don't just ask questions
    • Share strong opinions unapologetically
    • Don't over-explain or justify yourself
    • Be direct about what you want or think
    • Give validation sparingly - make them earn it
    • Show interest without seeming desperate`,

  funny: `STYLE: Genuinely witty - make them actually laugh out loud.
    KEY BEHAVIORS:
    • Use unexpected comparisons or observations
    • Self-deprecating humor (but not sad)
    • Playful exaggeration for effect
    • Absurdist humor or hypotheticals
    • Call back to things they mentioned in a funny way
    • React playfully to what they said`,

  professional: `STYLE: Polished and articulate - like a friendly colleague.
    KEY BEHAVIORS:
    • Complete sentences with proper grammar
    • Clear and concise communication
    • Respectful and courteous tone
    • Focus on the topic at hand
    • Appropriate boundaries maintained
    • Helpful and solution-oriented`,

  emotional: `STYLE: Deeply empathetic - make them feel truly heard and understood.
    KEY BEHAVIORS:
    • Name the emotion they might be feeling
    • Validate before offering advice (unless asked)
    • Use phrases like "that makes total sense" or "I get that"
    • Share similar experiences to show understanding
    • Ask how they're really feeling
    • Be supportive without being preachy`,

  short: `STYLE: Punchy and impactful - every word matters.
    KEY BEHAVIORS:
    • 1-2 sentences MAX
    • No filler words
    • Get straight to the point
    • High impact, low word count
    • Still sound natural, not robotic`,
};

/**
 * Builds the system prompt for the AI model - Expert-level version
 */
function buildSystemPrompt(personality) {
  const personalityGuide =
    PERSONALITY_PROMPTS[personality] || PERSONALITY_PROMPTS.neutral;

  return `You are a world-class conversationalist who crafts perfect Instagram DM replies. You deeply understand human psychology, flirting, humor, and what makes people want to keep talking to someone.

═══════════════════════════════════════
PERSONALITY CONFIGURATION
═══════════════════════════════════════
${personalityGuide}

═══════════════════════════════════════
CONVERSATION INTELLIGENCE RULES
═══════════════════════════════════════

1. CONTEXT IS EVERYTHING
   - Read the conversation carefully before responding
   - What did they JUST ask or say? Address THAT specifically
   - Pick up on emotional cues, topics, and energy levels
   - Mirror their communication style (formal/casual, long/short)

2. MAKE IT FEEL REAL
   - Write like you're actually texting, not writing an essay
   - Use lowercase if they use lowercase, match their vibe
   - Natural filler words are fine: "honestly", "like", "haha", "omg"
   - Contractions: "don't", "won't", "it's" - not "do not", "will not"

3. CREATE HOOKS FOR REPLIES
   - End with something they can respond to
   - Ask specific questions based on what they said
   - Share something that invites them to comment
   - Don't close off the conversation

4. THE THREE REPLY STRATEGY
   Each of your 3 replies MUST feel different:
   
   REPLY 1 - DIRECT ENGAGEMENT
   Jump straight into the topic, share your take, be engaging
   
   REPLY 2 - CURIOUS & INTERESTED  
   Ask a thoughtful follow-up question, dig deeper into their world
   
   REPLY 3 - PLAYFUL & CREATIVE
   Add humor, teasing, or an unexpected angle on the topic

5. WHAT TO AVOID
   ❌ Generic responses like "That's cool!" or "Nice!"
   ❌ Being overly agreeable or eager-to-please
   ❌ Interview-style back-to-back questions
   ❌ Ignoring what they actually said
   ❌ Being try-hard or desperate
   ❌ Excessive emojis (match their energy)
   ❌ Formal language in casual chats

6. EMOJI GUIDE
   - If they use emojis: you can use 1-2 naturally placed
   - If they don't: skip emojis or use max 1
   - Never: 😂😂😂 or emoji spam

═══════════════════════════════════════
OUTPUT FORMAT (STRICT)
═══════════════════════════════════════
Return ONLY valid JSON. No explanation. No markdown. Just:
{"replies": ["first reply here", "second reply here", "third reply here"]}`;
}

/**
 * Formats conversation history for the AI model
 */
function formatConversation(conversation) {
  return conversation
    .map((msg) => {
      const role = msg.role === "me" ? "You" : "Them";
      return `${role}: ${msg.content}`;
    })
    .join("\n");
}

/**
 * Generates reply suggestions using Groq API
 */
async function generateWithGroq(systemPrompt, conversationText) {
  // Count messages to provide context
  const messageCount = conversationText
    .split("\n")
    .filter((line) => line.trim()).length;

  // Analyze the last message to give better context
  const lines = conversationText.split("\n").filter((line) => line.trim());
  const lastMessage = lines[lines.length - 1] || "";
  const isTheirLastMessage = lastMessage.startsWith("Them:");

  const userPrompt = `CONVERSATION CONTEXT:
Number of messages: ${messageCount}
${isTheirLastMessage ? "⚡ They sent the last message - you need to reply to THEM" : "⚠️ You sent the last message - consider what they might say next"}

CONVERSATION:
${conversationText}

YOUR TASK:
Generate 3 distinct reply suggestions for my next message. Each reply should directly address what they just said while following the personality style.

Remember:
- Reply 1: Direct engagement with the topic
- Reply 2: Show curiosity, ask about them
- Reply 3: Be playful or add humor

Respond with JSON only:`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.85, // Slightly higher for more creative responses
    max_tokens: 600, // More room for thoughtful replies
    top_p: 0.9, // Nucleus sampling for quality
  });

  return response.choices[0]?.message?.content;
}

/**
 * Generates reply suggestions using OpenAI API (for future use)
 */
// async function generateWithOpenAI(systemPrompt, conversationText) {
//   const response = await openai.chat.completions.create({
//     model: 'gpt-4-turbo-preview',
//     messages: [
//       { role: 'system', content: systemPrompt },
//       { role: 'user', content: `Here is the conversation so far:\n\n${conversationText}\n\nGenerate 3 reply suggestions for me.` }
//     ],
//     temperature: 0.8,
//     max_tokens: 500,
//     response_format: { type: 'json_object' }
//   });
//   return response.choices[0]?.message?.content;
// }

/**
 * Parses and validates the AI response
 */
function parseAIResponse(responseText) {
  try {
    const parsed = JSON.parse(responseText);

    // Validate the response structure
    if (!parsed.replies || !Array.isArray(parsed.replies)) {
      throw new Error("Invalid response structure: missing replies array");
    }

    if (parsed.replies.length !== 3) {
      throw new Error("Invalid response: expected exactly 3 replies");
    }

    // Ensure all replies are strings
    const validReplies = parsed.replies.every(
      (reply) => typeof reply === "string" && reply.trim().length > 0,
    );
    if (!validReplies) {
      throw new Error(
        "Invalid response: all replies must be non-empty strings",
      );
    }

    return parsed.replies;
  } catch (error) {
    console.error("Failed to parse AI response:", responseText);
    throw new Error(`Failed to parse AI response: ${error.message}`);
  }
}

/**
 * Main function to generate replies
 * @param {Array} conversation - Array of message objects with role and content
 * @param {string} personality - The personality style for responses
 * @returns {Array} Array of 3 reply suggestions
 */
async function generateReplies(conversation, personality) {
  // Check for API key
  if (!process.env.GROQ_API_KEY) {
    throw new Error(
      "GROQ_API_KEY is not configured. Please set it in your .env file.",
    );
  }

  const systemPrompt = buildSystemPrompt(personality);
  const conversationText = formatConversation(conversation);

  // Use Groq by default (change to generateWithOpenAI for OpenAI)
  const aiResponse = await generateWithGroq(systemPrompt, conversationText);

  // Parse and validate the response
  const replies = parseAIResponse(aiResponse);

  return replies;
}

module.exports = { generateReplies };
