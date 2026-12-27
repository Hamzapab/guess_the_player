# ⚽ PitchGuess FC — Guess The Player

**Live:** [https://pitchguessfc.com](https://pitchguessfc.com)

A real-time, two-player football guessing game. Each player secretly picks a footballer, then takes turns interrogating their opponent with yes/no questions — *"Does he play in the Premier League?"*, *"Is he over 30?"* — narrowing down the possibilities until someone makes the sniper guess. Guess right and you win; guess wrong and the turn passes.

Available in **English, French, and Arabic** (with full RTL support).

---

## ✨ Features

- **Real-time multiplayer** — matchmaking, game rooms, and turn-based play over WebSockets (Socket.IO), with per-turn timers and disconnect handling.
- **Interrogation chat** — structured yes/no questioning with a full question history, so you can track every clue.
- **Sniper guess** — commit to a final answer at any point during your turn.
- **Player database** — searchable footballer cards with club, league, nationality, position, and age, seeded from external sports APIs.
- **Leaderboard** — persistent player statistics and rankings.
- **Authentication** — sign-up and sign-in powered by [Clerk](https://clerk.com), synced to MongoDB via webhooks.
- **Multilingual UI** — English / Français / العربية with automatic browser-language detection.
- **Voice-note questions** *(in development on `feature/voice-questions`)* — hold the mic, ask your question out loud, release to send — Messenger-style, in any language.
- **Performance-first** — route-level code splitting, WebP imagery, self-hosted fonts, gzip + long-lived caching, and hardened security headers. Current PageSpeed: **99–100 desktop / 96–100 mobile** across Performance, Accessibility, Best Practices, and SEO.

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7, Zustand, i18next, Lucide icons |
| Backend | Node.js, Express 5, TypeScript, Socket.IO, Zod |
| Database & cache | MongoDB (Mongoose), Redis (ioredis) |
| Auth | Clerk (frontend + backend SDKs, webhook sync) |
| Infrastructure | Docker Compose, Nginx (reverse proxy, HTTPS, security headers) |

## 🏗️ Architecture

```
                        ┌─────────────┐
   Browser ──HTTPS────▶ │    Nginx    │
                        └──────┬──────┘
                 static SPA    │    /api + WebSocket
              ┌────────────────┴────────────────┐
              ▼                                 ▼
     ┌─────────────────┐              ┌──────────────────┐
     │  React frontend │              │  Express backend │
     │  (Vite build)   │              │  + Socket.IO     │
     └─────────────────┘              └────────┬─────────┘
                                               │
                                    ┌──────────┴──────────┐
                                    ▼                     ▼
                              ┌──────────┐          ┌──────────┐
                              │ MongoDB  │          │  Redis   │
                              └──────────┘          └──────────┘

```

The frontend is a single-page app served by Nginx, which also proxies API and WebSocket traffic to the backend. Game state lives server-side: matchmaking, rooms, turns, and timers are handled by dedicated Socket.IO handlers (`matchmaking`, `room`, `game`), with Redis backing session/cache data and MongoDB storing users, players, games, and leaderboard stats.

## 📁 Project Structure

```
guess_the_player/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Game UI: chat, cards, modals, leaderboard
│       ├── pages/           # Home, Auth, Game, GameRoom, Leaderboard, HowToPlay
│       ├── locales/         # en / fr / ar translations
│       ├── store/           # Zustand state
│       └── api/             # REST client
├── server/                  # Express + Socket.IO backend
│   └── src/
│       ├── models/          # User, Player, Game, LeaderboardStats, VoiceNote
│       ├── routes/          # auth, games, players, leaderboard, Clerk webhook
│       ├── socket/          # matchmaking, room, game handlers, turn timer
│       └── scripts/         # Player seeding
├── docker-compose.yml       # Full stack: frontend, backend, MongoDB, Redis, Nginx
├── nginx.conf               # HTTP config
└── nginx.https.conf         # HTTPS config (production)
```

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- Docker & Docker Compose (recommended), or local MongoDB + Redis
- A [Clerk](https://dashboard.clerk.com) application (publishable + secret keys)

### Option A — Docker (full stack)

```bash
git clone https://github.com/Hamzapab/guess_the_player.git
cd guess_the_player
# create client/.env and server/.env (see below)
docker compose up -d --build
```

The app will be available at `http://localhost`.

### Option B — Local development

```bash
# Backend
cd server
npm install
npm run dev          # nodemon + ts-node, http://localhost:5000

# Frontend (separate terminal)
cd client
npm install
npm run dev          # Vite dev server, http://localhost:5173
```

### Environment variables

**`client/.env`**

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_BACKEND_API=http://localhost:5000
```

**`server/.env`**

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/guess_the_player
REDIS_URL=redis://localhost:6379
CLERK_SECRET_KEY=sk_test_...
```

### Seeding the player database

```bash
cd server
npm run seed
```

### Clerk webhook

Point a Clerk webhook at `POST /webhooks/clerk` (events: `user.created`, `user.updated`, `user.deleted`) so new accounts are synced into MongoDB. In production this is `https://pitchguessfc.com/webhooks/clerk`.

## 🎮 How to Play

1. Sign up and join matchmaking — you'll be paired with another player.
2. Each of you secretly chooses a footballer.
3. Take turns asking **yes/no questions** to narrow down your opponent's player.
4. When you're confident, make your **sniper guess**. Correct guess wins the game.
5. Climb the leaderboard with every win.

## 🔒 Security & Performance Notes

- HTTPS everywhere with HSTS, a strict Content-Security-Policy, and standard hardening headers served by Nginx.
- Clerk sessions are verified server-side on both REST routes and Socket.IO connections.
- Input validation with Zod on the backend.
- Aggressive static-asset caching with content-hashed filenames; HTML is never cached.

## 🗺️ Roadmap

- [ ] Voice-note questions (hold-to-record, any language) — in progress
- [ ] Friends list & private invite links
- [ ] Ranked seasons on the leaderboard
- [ ] More leagues and player data

## 👤 Author

**Hamza Bouzeboudja** — [GitHub](https://github.com/Hamzapab) · [X / Twitter](https://x.com/hamza_webdev)

## 📄 License

This project is not currently licensed for reuse. All rights reserved.
