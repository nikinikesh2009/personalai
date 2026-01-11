# PGMA - Personal Guidance & Memory Assistant

A recommendation-driven personal assistant that listens naturally, remembers long-term, and suggests next best actions.

## 🧠 Philosophy

- **NO fixed schedules** — just intelligent suggestions
- **NO daily plans** — adapts to your flow
- **NO checklists** — understands context
- **NO failure states** — only progress

## ✨ Features

- **Natural Language Input** — Just talk, no commands needed
- **Auto-Categorization** — STUDY, HEALTH, WORK, LIFE
- **Persistent Memory** — Remembers everything you share
- **Smart Recommendations** — Context-aware suggestions
- **Emotional Intelligence** — Respects your energy levels

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- OpenAI API Key

### Installation

1. **Clone and install dependencies:**

```bash
cd "ai assistant"
npm run install:all
```

2. **Configure environment:**

```bash
cd backend
copy .env.example .env
```

Edit `.env` and add your OpenAI API key:
```
OPENAI_API_KEY=your_key_here
```

3. **Start the development servers:**

```bash
# From root directory
npm run dev
```

This starts:
- Backend API on http://localhost:3001
- Frontend on http://localhost:3000

## 💬 Example Conversations

**You:** "I studied electromagnetic induction today"

**PGMA:** "Nice progress on EM induction! Since you're in the flow, I'd recommend exploring Faraday's law applications next — it builds directly on what you just learned."

---

**You:** "Physics feels hard today"

**PGMA:** "Totally get it — some days are like that. Try a lighter approach: watch a conceptual video or just review formulas you already know. No pressure."

---

**You:** "I trained chest at the gym"

**PGMA:** "Solid session! Tomorrow, give your chest and triceps a break. Back or legs would be a good follow-up."

## 🏗️ Architecture

```
├── backend/
│   ├── src/
│   │   ├── services/
│   │   │   ├── categoryClassifier.js  # Auto-detection
│   │   │   ├── memoryStore.js         # Persistent memory
│   │   │   └── recommendationEngine.js # AI suggestions
│   │   ├── routes/
│   │   │   ├── chat.js                # Chat API
│   │   │   └── memory.js              # Memory API
│   │   └── db/
│   │       └── init.js                # SQLite setup
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Chat.jsx               # Main chat
│   │   │   ├── Message.jsx            # Message bubble
│   │   │   └── Sidebar.jsx            # Category view
│   │   └── styles/                    # CSS files
│   └── package.json
│
└── package.json                       # Root workspace
```

## 📦 API Endpoints

### Chat

- `POST /api/chat` — Send message, get recommendation
- `GET /api/chat/history` — Get conversation history

### Memory

- `GET /api/memory/categories` — Get user's categories
- `GET /api/memory/recent` — Get recent memories
- `GET /api/memory/patterns` — Get detected patterns
- `GET /api/memory/summary` — Get category summary

## 🎯 Category Detection

PGMA automatically detects:

| Category | Subcategories |
|----------|--------------|
| STUDY | Physics, Maths, Programming, Chemistry, Biology |
| HEALTH | Gym, Sleep, Recovery, Cardio, Nutrition |
| WORK | Projects, Content, Research, Meetings |
| LIFE | Goals, Thoughts, Decisions, Emotions |

## 🔒 Data Storage

All data is stored locally in SQLite:
- `backend/data/pgma.db`

No cloud storage, no external tracking.

## 🛠️ Tech Stack

- **Frontend:** React + Vite
- **Backend:** Node.js + Express
- **Database:** SQLite (better-sqlite3)
- **AI:** OpenAI GPT-4o-mini
- **Styling:** Custom CSS

## 📝 License

MIT

---

*PGMA: Not an app. A personal guidance system.*
