# ✨ Instagram AI Copilot

> Your intelligent DM assistant - Never run out of things to say!

![Version](https://img.shields.io/badge/version-2.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## 🚀 Features

### Core Features

- **AI-Powered Reply Suggestions** - Get 3 contextually relevant reply options instantly
- **7 Personality Modes** - Neutral, Flirty, Confident, Funny, Professional, Emotional, Short
- **Context-Aware Analysis** - AI reads the entire conversation for relevant responses
- **One-Click Insert** - Click any suggestion to insert it into the message box
- **Dark Mode Support** - Seamlessly adapts to Instagram's theme

### Monetization Features

- **User Authentication** - JWT-based signup/login system
- **Usage Tracking** - Free tier limited to 5 suggestions/day
- **Premium Tiers** - Pro ($9/mo) and Business ($29/mo) plans
- **Stripe Integration** - Ready for payment processing (placeholder implementation)
- **Landing Page** - Beautiful marketing website with pricing

## 📁 Project Structure

```
ChatBot_Insta_Extension/
├── backend/                    # Node.js API server
│   ├── src/
│   │   ├── server.js          # Main Express server
│   │   ├── routes/
│   │   │   ├── generateReply.js  # AI reply generation
│   │   │   ├── auth.js           # Authentication routes
│   │   │   └── payments.js       # Stripe payment routes
│   │   ├── services/
│   │   │   └── aiService.js      # Groq AI integration
│   │   ├── middleware/
│   │   │   └── errorHandler.js   # Error handling
│   │   └── utils/
│   │       └── validators.js     # Input validation
│   ├── .env.example           # Environment template
│   └── package.json
├── extension/                  # Chrome Extension
│   ├── manifest.json          # Extension manifest
│   ├── content.js             # Instagram page injection
│   ├── background.js          # Service worker
│   ├── popup.html             # Extension popup UI
│   ├── popup.js               # Popup logic
│   └── styles.css             # Extension styles
└── website/                   # Marketing Website
    ├── index.html             # Landing page
    ├── login.html             # Login page
    ├── signup.html            # Signup page
    ├── dashboard.html         # User dashboard
    ├── styles.css             # Website styles
    ├── script.js              # Landing page JS
    ├── auth.css               # Auth pages styles
    └── auth.js                # Auth logic
```

## 🛠️ Installation

### Prerequisites

- Node.js 18+
- Chrome browser
- Groq API key ([Get one free](https://console.groq.com))

### Backend Setup

1. **Clone and install dependencies:**

```bash
cd backend
npm install
```

2. **Configure environment variables:**

```bash
cp .env.example .env
# Edit .env and add your GROQ_API_KEY
```

3. **Start the server:**

```bash
npm run dev
```

The server will start at `http://localhost:3000`

### Chrome Extension Setup

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select the `extension/` folder
5. The extension icon will appear in your toolbar

### Website Setup

1. Open `website/index.html` in a browser, or
2. Use a local server:

```bash
npx serve website
```

## 🔧 API Endpoints

### Public Endpoints

| Method | Endpoint          | Description             |
| ------ | ----------------- | ----------------------- |
| GET    | `/health`         | Health check            |
| GET    | `/pricing`        | Get pricing info        |
| POST   | `/generate-reply` | Generate AI suggestions |

### Authentication

| Method | Endpoint                | Description        |
| ------ | ----------------------- | ------------------ |
| POST   | `/auth/signup`          | Create account     |
| POST   | `/auth/login`           | Login              |
| GET    | `/auth/me`              | Get user profile   |
| POST   | `/auth/check-usage`     | Check usage limits |
| POST   | `/auth/increment-usage` | Track usage        |
| POST   | `/auth/upgrade`         | Upgrade plan       |

### Payments (Ready for Stripe)

| Method | Endpoint                            | Description      |
| ------ | ----------------------------------- | ---------------- |
| POST   | `/payments/create-checkout-session` | Start checkout   |
| POST   | `/payments/webhook`                 | Stripe webhooks  |
| POST   | `/payments/create-portal-session`   | Billing portal   |
| GET    | `/payments/subscription-status`     | Get subscription |

## 💰 Pricing Tiers

| Feature           | Free | Pro ($9/mo) | Business ($29/mo) |
| ----------------- | ---- | ----------- | ----------------- |
| Daily suggestions | 5    | Unlimited   | Unlimited         |
| Personality modes | 3    | 7           | 7 + Custom        |
| Team members      | 1    | 1           | 5                 |
| Priority support  | ❌   | ✅          | ✅                |
| Analytics         | ❌   | ❌          | ✅                |

## 🔐 Environment Variables

```bash
# Required
GROQ_API_KEY=your_groq_api_key
JWT_SECRET=your_jwt_secret

# Optional
PORT=3000
FRONTEND_URL=http://localhost:5500

# Stripe (for payments)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

## 🚀 Deployment

### Backend (Render/Railway/Heroku)

1. Push code to GitHub
2. Connect your hosting provider
3. Set environment variables
4. Deploy!

### Extension (Chrome Web Store)

1. Create a Chrome Developer account ($5 one-time fee)
2. Create a ZIP of the `extension/` folder
3. Submit for review
4. Publish!

### Website (Vercel/Netlify)

1. Connect your repo
2. Set build directory to `website/`
3. Deploy!

## 📈 Future Enhancements

- [ ] Database integration (PostgreSQL/MongoDB)
- [ ] Real Stripe payment processing
- [ ] Google OAuth login
- [ ] Mobile app version
- [ ] Analytics dashboard
- [ ] Custom personality training
- [ ] Multi-language support

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT License - feel free to use this for personal or commercial projects.

## 🆘 Support

- Email: support@aicopilot.com
- Twitter: @aicopilot
- Issues: GitHub Issues

---

Made with ❤️ by Saad
