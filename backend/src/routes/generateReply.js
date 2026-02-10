/**
 * Generate Reply Route Handler - Dating Edition
 *
 * Handles POST /generate-reply requests
 * Plus new dating-specific endpoints:
 * - Ice breaker generation
 * - Conversation coaching
 * - Profile bio generation
 * - Confidence tips
 */

const {
  generateReplies,
  generateIceBreakers,
  analyzeConversation,
  generateBios,
} = require("../services/aiService");
const { validateRequest } = require("../utils/validators");

/**
 * Valid personality types — dating-focused
 */
const VALID_PERSONALITIES = [
  // Free tier
  "warmup",
  "smooth",
  "chill",
  // Pro tier
  "flirty",
  "bold",
  "witty",
  "deep",
  "rizz",
];

// Confidence tips pool — served randomly
const CONFIDENCE_TIPS = [
  {
    title: "They swiped right on you too",
    tip: "Remember — they're talking to you because they WANT to. You've already passed the first test. Now just be yourself.",
    emoji: "💪",
  },
  {
    title: "Imperfect > Perfect",
    tip: "A genuine, slightly imperfect message beats a 'perfect' one every time. People connect with real, not rehearsed.",
    emoji: "✨",
  },
  {
    title: "They're probably nervous too",
    tip: "Fun fact: most people are just as nervous about texting as you are. The person on the other side is human too.",
    emoji: "🤝",
  },
  {
    title: "It's just a text, not a wedding proposal",
    tip: "Don't put too much pressure on any single message. Conversations are marathons, not sprints. One message won't make or break everything.",
    emoji: "📱",
  },
  {
    title: "Rejection is redirection",
    tip: "If someone doesn't vibe with you, that's not a failure — it's a filter. The right person will love the way you communicate.",
    emoji: "🎯",
  },
  {
    title: "Ask yourself: Would I reply to this?",
    tip: "Before sending, read your message as if you received it. Would you want to respond? If yes, hit send. If no, adjust.",
    emoji: "🪞",
  },
  {
    title: "Quality over quantity",
    tip: "One thoughtful message beats five 'hey' messages. Take your time — there's no rush to respond instantly.",
    emoji: "💎",
  },
  {
    title: "Your story is interesting",
    tip: "You have unique experiences, opinions, and interests that nobody else has. Share them. That's what makes you attractive.",
    emoji: "📖",
  },
  {
    title: "Humor is a superpower",
    tip: "You don't need to be a comedian. Just be genuine and a little playful. Making someone smile is the easiest way to their heart.",
    emoji: "😄",
  },
  {
    title: "The 24-hour rule",
    tip: "If you're agonizing over a reply, save it as a draft and look at it in an hour. Fresh eyes = better perspective.",
    emoji: "⏰",
  },
  {
    title: "Everyone starts somewhere",
    tip: "The smoothest texter you know was once terrible at it too. Every conversation is practice, and you're getting better every time.",
    emoji: "🚀",
  },
  {
    title: "Be interested, not interesting",
    tip: "The secret to being attractive in conversation? Show genuine curiosity about the other person. People love feeling heard.",
    emoji: "👂",
  },
];

/**
 * Main handler for generate-reply endpoint
 */
async function generateReplyHandler(req, res, next) {
  try {
    const { conversation, personality = "warmup" } = req.body;

    const validationError = validateRequest(
      conversation,
      personality,
      VALID_PERSONALITIES,
    );
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    // Limit conversation to last 15 messages for better context
    const limitedConversation = conversation.slice(-15);
    const replies = await generateReplies(limitedConversation, personality);

    // Include a random confidence tip with every response
    const randomTip =
      CONFIDENCE_TIPS[Math.floor(Math.random() * CONFIDENCE_TIPS.length)];

    return res.json({
      replies,
      tip: randomTip,
      personality,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Handler for ice breaker generation
 */
async function iceBreakersHandler(req, res, next) {
  try {
    const { interests, storyContent, bio } = req.body;

    const result = await generateIceBreakers({
      interests,
      storyContent,
      bio,
    });

    return res.json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * Handler for conversation coaching/analysis
 */
async function coachHandler(req, res, next) {
  try {
    const { conversation } = req.body;

    if (
      !conversation ||
      !Array.isArray(conversation) ||
      conversation.length < 2
    ) {
      return res.status(400).json({
        error: "Need at least 2 messages in the conversation to analyze",
      });
    }

    const analysis = await analyzeConversation(conversation);
    return res.json(analysis);
  } catch (error) {
    next(error);
  }
}

/**
 * Handler for profile bio generation
 */
async function bioHandler(req, res, next) {
  try {
    const { interests, personality, lookingFor, age } = req.body;

    const bios = await generateBios({
      interests,
      personality,
      lookingFor,
      age,
    });

    return res.json(bios);
  } catch (error) {
    next(error);
  }
}

/**
 * Handler for confidence tips
 */
function tipsHandler(req, res) {
  // Return 3 random unique tips
  const shuffled = [...CONFIDENCE_TIPS].sort(() => 0.5 - Math.random());
  const selectedTips = shuffled.slice(0, 3);

  return res.json({ tips: selectedTips });
}

/**
 * Handler for personality info
 */
function personalitiesHandler(req, res) {
  const personalities = {
    free: [
      {
        id: "warmup",
        name: "Warm Up",
        emoji: "☕",
        description: "Gentle & friendly — perfect for getting started",
        tier: "free",
      },
      {
        id: "smooth",
        name: "Smooth",
        emoji: "🎵",
        description: "Naturally charming without trying too hard",
        tier: "free",
      },
      {
        id: "chill",
        name: "Chill",
        emoji: "😎",
        description: "Relaxed and effortlessly cool",
        tier: "free",
      },
    ],
    pro: [
      {
        id: "flirty",
        name: "Flirty",
        emoji: "😘",
        description: "Playful chemistry builder",
        tier: "pro",
      },
      {
        id: "bold",
        name: "Bold",
        emoji: "🔥",
        description: "Confident and magnetic",
        tier: "pro",
      },
      {
        id: "witty",
        name: "Witty",
        emoji: "😂",
        description: "Quick and genuinely funny",
        tier: "pro",
      },
      {
        id: "deep",
        name: "Deep",
        emoji: "🌙",
        description: "Meaningful and emotionally intelligent",
        tier: "pro",
      },
      {
        id: "rizz",
        name: "Rizz",
        emoji: "👑",
        description: "Maximum charisma — the ultimate mode",
        tier: "pro",
      },
    ],
  };

  return res.json(personalities);
}

module.exports = {
  generateReplyHandler,
  iceBreakersHandler,
  coachHandler,
  bioHandler,
  tipsHandler,
  personalitiesHandler,
};
