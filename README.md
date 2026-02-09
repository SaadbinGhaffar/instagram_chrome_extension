# 🤖 Instagram AI Copilot

A real-time AI reply suggestion assistant for Instagram Web DMs. This Chrome extension helps you craft the perfect replies by analyzing conversation context and generating intelligent suggestions.

![Instagram AI Copilot](https://img.shields.io/badge/Chrome-Extension-blue?style=flat-square&logo=google-chrome)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-green?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-18+-brightgreen?style=flat-square&logo=node.js)

## ✨ Features

- 🔍 **Smart Message Extraction**: Automatically extracts the last 5-10 messages from your conversation
- 🤖 **AI-Powered Suggestions**: Generates 3 contextual reply suggestions using Groq's Llama 3 70B model
- 🎭 **Multiple Personalities**: Choose from 7 different reply styles (Neutral, Flirty, Confident, Funny, Professional, Emotional, Short)
- 🎨 **Clean UI**: Minimal, modern interface that doesn't break Instagram's layout
- 🌙 **Dark Mode Support**: Automatically adapts to Instagram's theme
- 🔒 **Privacy First**: Messages are only sent to your own backend, never stored

## 📁 Project Structure

```
ChatBot_Insta_Extension/
├── backend/                    # Node.js Backend Server
│   ├── src/
│   │   ├── server.js          # Express server entry point
│   │   ├── routes/
│   │   │   └── generateReply.js
│   │   ├── services/
│   │   │   └── aiService.js   # Groq API integration
│   │   ├── middleware/
│   │   │   └── errorHandler.js
│   │   └── utils/
│   │       └── validators.js
│   ├── package.json
│   ├── .env.example
│   └── .gitignore
│
├── extension/                  # Chrome Extension
│   ├── manifest.json          # Extension manifest (v3)
│   ├── background.js          # Service worker
│   ├── content.js             # Content script (main logic)
│   ├── styles.css             # Injected styles
│   ├── popup.html             # Settings popup UI
│   ├── popup.js               # Popup functionality
│   └── icons/                 # Extension icons
│       ├── icon16.png
│       ├── icon32.png
│       ├── icon48.png
│       └── icon128.png
│
└── README.md
```

## 🚀 Installation

### Prerequisites

- Node.js 18+ installed
- Chrome browser
- Groq API key (get one at [console.groq.com](https://console.groq.com))

### Backend Setup

1. **Navigate to backend directory:**

   ```bash
   cd backend
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Configure environment variables:**

   ```bash
   # Copy the example env file
   cp .env.example .env

   # Edit .env and add your Groq API key
   GROQ_API_KEY=your_groq_api_key_here
   PORT=3000
   ```

4. **Start the server:**

   ```bash
   # Development (with auto-reload)
   npm run dev

   # Production
   npm start
   ```

5. **Verify it's running:**
   - Open http://localhost:3000/health
   - You should see: `{"status":"ok","message":"Instagram AI Copilot API is running"}`

### Chrome Extension Setup

1. **Open Chrome Extensions page:**
   - Go to `chrome://extensions/`
   - Or: Menu → More Tools → Extensions

2. **Enable Developer Mode:**
   - Toggle "Developer mode" in the top right corner

3. **Load the extension:**
   - Click "Load unpacked"
   - Select the `extension` folder from this project

4. **Configure the extension:**
   - Click the extension icon in Chrome toolbar
   - Verify API URL is `http://localhost:3000`
   - Choose your preferred personality
   - Click "Save Settings"

## 🎯 Usage

1. **Go to Instagram Web:** Navigate to [instagram.com](https://www.instagram.com)

2. **Open a DM conversation:** Click on any direct message thread

3. **Look for the AI button:** You'll see a `✨ AI Suggest` button near the message input

4. **Get suggestions:** Click the button to generate 3 reply suggestions

5. **Use a suggestion:** Click any suggestion to auto-fill the input (won't auto-send)

6. **Edit and send:** Review the suggestion, edit if needed, then send manually

## 🎭 Personality Types

| Personality     | Description                            |
| --------------- | -------------------------------------- |
| 😐 Neutral      | Balanced, friendly, and conversational |
| 😘 Flirty       | Playful, charming, subtly flirtatious  |
| 💪 Confident    | Assertive and direct                   |
| 😄 Funny        | Witty and humorous                     |
| 👔 Professional | Formal and business-appropriate        |
| ❤️ Emotional    | Empathetic and warm                    |
| ⚡ Short        | Brief, 1-2 sentences max               |

## 🔧 API Reference

### Generate Reply

**Endpoint:** `POST /generate-reply`

**Request Body:**

```json
{
  "conversation": [
    { "role": "user", "content": "Hey, how are you?" },
    { "role": "me", "content": "I'm doing great! Just got back from the gym" },
    { "role": "user", "content": "Nice! What exercises did you do?" }
  ],
  "personality": "confident"
}
```

**Response:**

```json
{
  "replies": [
    "I crushed a full upper body workout today! Bench press, rows, and some killer shoulder exercises. Feeling pumped! 💪",
    "Hit chest and back today! Nothing beats that post-workout feeling. You work out too?",
    "Full push-pull session! Started with heavy bench and ended with some lat pulldowns. What about you, you into fitness?"
  ]
}
```

## 🔄 Switching from Groq to OpenAI

The backend is designed for easy provider switching:

1. **Install OpenAI package:**

   ```bash
   npm install openai
   ```

2. **Update `.env`:**

   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   AI_PROVIDER=openai
   ```

3. **Modify `aiService.js`:**
   - Uncomment the OpenAI import and client initialization
   - Change `generateWithGroq` to `generateWithOpenAI` in the `generateReplies` function
   - Update model to `gpt-4-turbo-preview` or your preferred model

## 🔒 Security Notes

- The extension only activates on Instagram domains
- Messages are sent only to your configured backend, never to third parties
- No data is stored persistently (except your settings in Chrome storage)
- API keys are never exposed in the extension

## 🐛 Troubleshooting

### "API not responding" error

- Make sure the backend server is running
- Check if the API URL in settings matches your server
- Verify GROQ_API_KEY is set correctly in `.env`

### Button not appearing

- Refresh Instagram page
- Make sure you're in a DM conversation (URL contains `/direct/`)
- Check Chrome console for errors (F12 → Console)

### "No messages found" error

- Instagram may have updated their DOM structure
- Open an issue with the Chrome console logs

## 📜 License

MIT License - feel free to use and modify!

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

**Note:** This is an assistant tool, not an automation bot. It helps you craft replies but never sends messages automatically.
