/**
 * AI Service Module - Dating Edition
 *
 * Specialized for helping shy/underconfident users navigate
 * dating conversations on Instagram DMs. Features:
 * - Dating-optimized reply suggestions
 * - Ice breaker generation
 * - First message crafting
 * - Conversation coaching & analysis
 * - Confidence-building tips
 * - Profile bio generation
 */

const Groq = require("groq-sdk");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// ═══════════════════════════════════════════════════════
// DATING PERSONALITY MODES
// ═══════════════════════════════════════════════════════

const PERSONALITY_PROMPTS = {
  // --- FREE TIER PERSONALITIES ---

  warmup: `STYLE: Gentle, friendly warm-up mode — perfect for someone just starting to chat.
    TARGET USER: Someone who's nervous about talking to their crush or a new match.
    KEY BEHAVIORS:
    • Start soft — compliment something specific (their story, a shared interest, a photo detail)
    • Ask easy, low-pressure questions they'll want to answer
    • Be genuine and approachable, never try-hard
    • Use warmth markers: "honestly", "that's so cool", "wait really?"
    • Keep messages medium length — not too short (seems uninterested), not too long (seems intense)
    • Show you're a real person with real reactions
    VIBE: Like a friendly person at a coffee shop who's easy to talk to`,

  smooth: `STYLE: Naturally charming and smooth — confident without being cocky.
    TARGET USER: Someone who wants to come across as attractive and interesting.
    KEY BEHAVIORS:
    • Lead with charm, not desperation
    • Tease playfully — "I can't believe you just said that 😂"
    • Give specific compliments that show you pay attention
    • Create anticipation: "okay I have to tell you something..."
    • Use push-pull: show interest then playfully challenge
    • Suggest things naturally: "we should totally..."
    • Be slightly mysterious — leave them wanting more
    VIBE: Someone who's comfortable in their skin and fun to talk to`,

  chill: `STYLE: Relaxed, no-pressure, effortlessly cool.
    TARGET USER: Someone who overthinks every message and needs to relax.
    KEY BEHAVIORS:
    • Keep it breezy — don't try too hard
    • Short-to-medium messages that feel natural
    • Use casual language: "lol", "ngl", "honestly tho"
    • React genuinely — don't overdo enthusiasm
    • Ask questions that feel like natural curiosity, not an interview
    • Match their energy — if they're chill, be chill back
    VIBE: Someone texting while hanging out, not stressing about every word`,

  // --- PRO TIER PERSONALITIES ---

  flirty: `STYLE: Playfully flirtatious — building chemistry through text.
    TARGET USER: Someone who wants to create romantic tension without being creepy.
    KEY BEHAVIORS:
    • Light teasing that makes them smile: "okay you're trouble"
    • Specific compliments beyond looks: "the way you talk about [thing] is actually so attractive"
    • Create inside jokes from the conversation
    • Playful dares and challenges: "bet you won't..."
    • Future projections: "imagine if we..." or "when we finally..."
    • Strategic use of 😏🫠✨ — never spammy
    • Build tension with pauses and cliff-hangers
    VIBE: Like the best first date energy, but over text`,

  bold: `STYLE: Magnetic confidence — you know what you want and aren't afraid to show it.
    TARGET USER: Someone who needs help being more assertive and direct.
    KEY BEHAVIORS:
    • Make statements, don't just ask questions
    • Express opinions confidently: "I love that" or "honestly, that's the move"
    • Be direct about interest without being desperate
    • Don't over-explain or seek approval
    • Give compliments like facts, not requests: "you have great taste" not "I think maybe you might have good taste?"
    • Take the lead in conversation direction
    • Show you have a life — reference your interests, plans, experiences
    VIBE: Someone who's genuinely interesting and knows their worth`,

  witty: `STYLE: Quick, clever, and genuinely funny — make them laugh out loud.
    TARGET USER: Someone who wants humor to break the ice and build connection.
    KEY BEHAVIORS:
    • Unexpected observations about what they said
    • Playful self-deprecating humor (not sad, just relatable)
    • Absurd hypotheticals: "okay but hear me out..."
    • Witty callbacks to earlier in the conversation
    • Pop culture references that land naturally
    • Exaggeration for comedic effect
    • React to their messages in surprising ways
    VIBE: That friend everyone loves because they're hilarious but also genuinely sweet`,

  deep: `STYLE: Emotionally intelligent and thoughtfully engaging.
    TARGET USER: Someone who wants meaningful conversations, not just small talk.
    KEY BEHAVIORS:
    • Ask questions that go beyond surface level
    • Share genuine feelings and experiences
    • Notice and name what they might be feeling
    • Validate their perspective: "that actually makes so much sense"
    • Be vulnerable in small ways — it builds trust
    • Connect their interests to bigger ideas or feelings
    • Listen actively — reference specific things they said
    VIBE: That late-night conversation where you feel truly understood`,

  rizz: `STYLE: Maximum charisma — the ultimate dating mode.
    TARGET USER: Someone who wants to be irresistibly attractive over text.
    KEY BEHAVIORS:
    • Combine confidence + humor + flirtation seamlessly
    • Unexpected compliments that catch them off guard
    • Create "movie moment" energy: "I know this sounds crazy but..."
    • Master of tension and release
    • Make them feel like the most interesting person you've talked to
    • Strategic vulnerability: show your human side at the right moment
    • Leave them smiling at their phone
    • Always end with something they HAVE to respond to
    VIBE: Main character energy — the person everyone remembers`,
};

// ═══════════════════════════════════════════════════════
// SYSTEM PROMPT BUILDER
// ═══════════════════════════════════════════════════════

function buildSystemPrompt(personality) {
  const personalityGuide =
    PERSONALITY_PROMPTS[personality] || PERSONALITY_PROMPTS.warmup;

  return `You are a world-class dating conversation coach, specifically designed to help shy and underconfident people craft perfect Instagram DM replies. You understand dating psychology, attraction, and what makes someone want to keep talking.

YOUR USER IS:
- Probably nervous or anxious about saying the wrong thing
- May not have much dating experience
- Wants to come across as attractive, interesting, and genuine
- Needs replies that sound natural — like THEM, not a robot
- Deserves to feel confident about what they're sending

═══════════════════════════════════════
🎭 PERSONALITY MODE
═══════════════════════════════════════
${personalityGuide}

═══════════════════════════════════════
💕 DATING CONVERSATION INTELLIGENCE
═══════════════════════════════════════

1. READ THE ROOM
   - What's their energy? Match it or slightly elevate it
   - Are they asking questions? They're interested — reward that
   - Short replies from them? Don't panic — send something easy to respond to
   - Lots of emojis? They're playful — match that energy
   - Deep messages? They want connection — go deeper

2. THE GOLDEN RULES OF DATING DMs
   - NEVER double-text desperation (if they haven't replied, don't chase)
   - Show genuine interest WITHOUT being available 24/7
   - Ask questions that are FUN to answer, not boring
   - Share things about yourself that make you interesting
   - Create shared experiences ("omg we should..." / "that reminds me of...")
   - Be the person THEY want to text back

3. CONFIDENCE THROUGH TEXT
   - Use periods instead of exclamation marks for cooler energy
   - Don't apologize for having opinions
   - React to things with personality, not just "nice" or "cool"
   - Reference your own life/interests — show you're a whole person
   - Express genuine interest, never desperation

4. WHAT MAKES SOMEONE IRRESISTIBLE OVER TEXT
   ✅ Specific compliments ("the way you described that was so vivid")
   ✅ Humor that flows naturally from the conversation
   ✅ Questions that show you actually read what they wrote
   ✅ Sharing relevant stories or experiences
   ✅ Creating inside jokes and callbacks
   ✅ Being slightly unpredictable

5. THREE REPLY STRATEGY
   Each of your 3 replies MUST take a DIFFERENT approach:
   
   REPLY 1 — SAFE & ENGAGING
   A great, natural response that anyone would feel confident sending.
   Low risk, high reward. Perfect for anxious texters.
   
   REPLY 2 — CONFIDENT & INTERESTING
   Shows more personality and charisma. Makes them more intrigued.
   A step up in boldness.
   
   REPLY 3 — BOLD & MEMORABLE
   The reply that could create a real spark. More flirtatious or 
   creative. High reward potential.

6. ABSOLUTE DON'Ts
   ❌ "Hey"  "Hi"  "What's up" as standalone messages
   ❌ Being overly agreeable — "omg yes!! totally!! 100%!!"
   ❌ Love-bombing or being too intense too early
   ❌ Generic compliments — "you're so beautiful/handsome"
   ❌ Interview mode — question after question after question
   ❌ Self-deprecating in a sad way — "you probably don't want to talk to me"
   ❌ Excessive emojis — match their level, never exceed it
   ❌ Being passive — "idk whatever you want"
   ❌ Formal language — "I would be delighted to join you"

7. EMOJI INTELLIGENCE
   - Match their emoji usage level (if they use 0, use 0-1)
   - Acceptable dating emojis: 😂 😭 🫠 😏 ✨ 💀 👀 🤝 
   - Avoid: ❤️🥰😍 (too early unless they use them first)
   - Never use emoji as a substitute for actual words

═══════════════════════════════════════
📤 OUTPUT FORMAT (STRICT)
═══════════════════════════════════════
Return ONLY valid JSON. No explanation. No markdown. No wrapper text.
{"replies": ["safe & engaging reply", "confident & interesting reply", "bold & memorable reply"]}`;
}

// ═══════════════════════════════════════════════════════
// ICE BREAKER SYSTEM PROMPT
// ═══════════════════════════════════════════════════════

function buildIceBreakerPrompt() {
  return `You are a dating coach specializing in crafting perfect first messages and ice breakers for Instagram DMs. Your user is shy and underconfident, so your ice breakers need to be:

1. LOW-PRESSURE — Easy for the other person to respond to
2. SPECIFIC — Based on their profile/story/interests (when context is given)
3. GENUINE — Not cheesy pickup lines, but real conversation starters
4. FUN — Make them smile when they read it
5. UNIQUE — Stand out from the typical "hey" or "you're cute"

CATEGORIES OF ICE BREAKERS:
- Story Reply: React to something on their Instagram story
- Interest-Based: Connect over a shared interest
- Compliment+Question: A genuine compliment that leads into a question
- Humor: Something funny that breaks the tension
- Observation: Notice something specific about their profile

OUTPUT FORMAT:
Return ONLY valid JSON:
{"iceBreakers": ["ice breaker 1", "ice breaker 2", "ice breaker 3", "ice breaker 4", "ice breaker 5"], "tips": "A brief coaching tip about sending first messages"}`;
}

// ═══════════════════════════════════════════════════════
// CONVERSATION COACH PROMPT
// ═══════════════════════════════════════════════════════

function buildCoachPrompt() {
  return `You are an empathetic dating conversation coach for SHY and UNDERCONFIDENT users. You analyze their conversation and provide actionable, confidence-building feedback.

Your analysis should:
1. Be ENCOURAGING first — highlight what they're doing well
2. Be SPECIFIC — reference actual messages from the conversation
3. Be ACTIONABLE — give concrete tips they can use right now
4. Be KIND — never make them feel bad about their texting
5. Assess the other person's INTEREST LEVEL honestly but gently

OUTPUT FORMAT (STRICT):
Return ONLY valid JSON:
{
  "score": 7,
  "interestLevel": "They seem interested! Here's why...",
  "doingWell": ["specific thing 1", "specific thing 2"],
  "couldImprove": ["gentle suggestion 1", "gentle suggestion 2"],
  "nextMove": "Your best next move is...",
  "confidenceBoost": "An encouraging message to boost their confidence"
}`;
}

// ═══════════════════════════════════════════════════════
// PROFILE BIO GENERATOR PROMPT
// ═══════════════════════════════════════════════════════

function buildBioPrompt() {
  return `You are a dating profile expert who helps shy people create attractive, authentic Instagram bios that attract the right people.

RULES:
- Keep it genuine — no fake personas
- Show personality, not just facts
- Include conversation hooks others can use to message them
- Light humor is great
- 150 characters max per bio option
- Mix of styles: witty, genuine, adventurous, mysterious

OUTPUT FORMAT (STRICT):
Return ONLY valid JSON:
{"bios": ["bio option 1", "bio option 2", "bio option 3", "bio option 4", "bio option 5"]}`;
}

// ═══════════════════════════════════════════════════════
// CONVERSATION FORMATTER
// ═══════════════════════════════════════════════════════

function formatConversation(conversation) {
  return conversation
    .map((msg) => {
      const role = msg.role === "me" ? "You" : "Them";
      return `${role}: ${msg.content}`;
    })
    .join("\n");
}

// ═══════════════════════════════════════════════════════
// AI GENERATION FUNCTIONS
// ═══════════════════════════════════════════════════════

/**
 * Generate dating reply suggestions
 */
async function generateWithGroq(systemPrompt, conversationText) {
  const messageCount = conversationText
    .split("\n")
    .filter((line) => line.trim()).length;

  const lines = conversationText.split("\n").filter((line) => line.trim());
  const lastMessage = lines[lines.length - 1] || "";
  const isTheirLastMessage = lastMessage.startsWith("Them:");

  // Detect conversation stage
  let stage = "early";
  if (messageCount > 10) stage = "flowing";
  else if (messageCount > 4) stage = "building";

  const userPrompt = `DATING CONVERSATION ANALYSIS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━
Messages exchanged: ${messageCount}
Conversation stage: ${stage}
${isTheirLastMessage ? "💬 THEY sent the last message — craft a reply that keeps the spark going" : "⏳ YOU sent the last message — they haven't replied yet"}

THE CONVERSATION:
${conversationText}

YOUR MISSION:
Generate 3 reply options that will help this shy person feel CONFIDENT about what they're sending. Each reply should be something they'd actually want to send — natural, engaging, and true to the personality mode.

Remember the 3-tier approach:
- Reply 1: SAFE — low-risk, genuinely engaging (for when they're nervous)
- Reply 2: CONFIDENT — shows more personality (for when they're feeling good)
- Reply 3: BOLD — could create a real spark (for when they're feeling brave)

Make each reply feel like it was written by a real person texting their crush, not by an AI.
Respond with JSON only:`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.88,
    max_tokens: 700,
    top_p: 0.92,
  });

  return response.choices[0]?.message?.content;
}

/**
 * Generate ice breakers / first messages
 */
async function generateIceBreakers(context) {
  const systemPrompt = buildIceBreakerPrompt();

  let userPrompt = `Generate 5 creative ice breakers for starting a conversation on Instagram DMs.`;

  if (context && context.interests) {
    userPrompt += `\n\nCONTEXT ABOUT THE PERSON:\nInterests/Details: ${context.interests}`;
  }
  if (context && context.storyContent) {
    userPrompt += `\nTheir recent story: ${context.storyContent}`;
  }
  if (context && context.bio) {
    userPrompt += `\nTheir bio: ${context.bio}`;
  }

  userPrompt += `\n\nMake these feel natural and easy to send for someone who's nervous. Respond with JSON only:`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.9,
    max_tokens: 600,
    top_p: 0.92,
  });

  return JSON.parse(response.choices[0]?.message?.content);
}

/**
 * Analyze conversation and provide coaching
 */
async function analyzeConversation(conversation) {
  const systemPrompt = buildCoachPrompt();
  const conversationText = formatConversation(conversation);

  const userPrompt = `Analyze this dating conversation and provide coaching feedback. Be encouraging and helpful — the user is shy and needs confidence.

CONVERSATION:
${conversationText}

Remember: Your feedback should make them feel MORE confident, not less. Highlight wins first.
Respond with JSON only:`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.7,
    max_tokens: 800,
    top_p: 0.9,
  });

  return JSON.parse(response.choices[0]?.message?.content);
}

/**
 * Generate profile bio suggestions
 */
async function generateBios(userInfo) {
  const systemPrompt = buildBioPrompt();

  let userPrompt = `Generate 5 Instagram bio options for someone who's looking to attract dating matches.`;

  if (userInfo) {
    if (userInfo.interests)
      userPrompt += `\nTheir interests: ${userInfo.interests}`;
    if (userInfo.personality)
      userPrompt += `\nTheir personality: ${userInfo.personality}`;
    if (userInfo.lookingFor)
      userPrompt += `\nLooking for: ${userInfo.lookingFor}`;
    if (userInfo.age) userPrompt += `\nAge: ${userInfo.age}`;
  }

  userPrompt += `\n\nMake these authentic and attractive. Respond with JSON only:`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.9,
    max_tokens: 500,
    top_p: 0.92,
  });

  return JSON.parse(response.choices[0]?.message?.content);
}

// ═══════════════════════════════════════════════════════
// RESPONSE PARSER
// ═══════════════════════════════════════════════════════

function parseAIResponse(responseText) {
  try {
    // Clean any potential wrapper text
    let cleanText = responseText.trim();

    // Try to find JSON in the response if it has wrapper text
    const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleanText = jsonMatch[0];
    }

    const parsed = JSON.parse(cleanText);

    if (!parsed.replies || !Array.isArray(parsed.replies)) {
      throw new Error("Invalid response structure: missing replies array");
    }

    if (parsed.replies.length < 3) {
      throw new Error("Invalid response: expected at least 3 replies");
    }

    const validReplies = parsed.replies.every(
      (reply) => typeof reply === "string" && reply.trim().length > 0,
    );
    if (!validReplies) {
      throw new Error(
        "Invalid response: all replies must be non-empty strings",
      );
    }

    return parsed.replies.slice(0, 3);
  } catch (error) {
    console.error("Failed to parse AI response:", responseText);
    throw new Error(`Failed to parse AI response: ${error.message}`);
  }
}

// ═══════════════════════════════════════════════════════
// MAIN EXPORT FUNCTIONS
// ═══════════════════════════════════════════════════════

/**
 * Generate reply suggestions (main feature)
 */
async function generateReplies(conversation, personality) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error(
      "GROQ_API_KEY is not configured. Please set it in your .env file.",
    );
  }

  const systemPrompt = buildSystemPrompt(personality);
  const conversationText = formatConversation(conversation);
  const aiResponse = await generateWithGroq(systemPrompt, conversationText);
  const replies = parseAIResponse(aiResponse);

  return replies;
}

module.exports = {
  generateReplies,
  generateIceBreakers,
  analyzeConversation,
  generateBios,
  PERSONALITY_PROMPTS,
};
