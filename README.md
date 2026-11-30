# Royal Club — Live 6-Player Texas Hold'em

A real-time, web-based **No-Limit Texas Hold'em** poker platform supporting up to **6 live players** per private table, built with an authoritative Node.js + Socket.IO backend and a rich, tactile casino-table frontend.

---

## Features

- **Live Casino Table Experience**
  - Multi-layered oval poker table with padded espresso leather rail, brass cupholders, mahogany racetrack, brushed gold bezel, and textured baize felt.
  - Physical dealer station with 5-denomination chip tray, 52-card linen deck shoe, and live burn card pile.
  - Authentic playing cards with classic pip layouts, court crests, 3D flip animations, and directional dealing trajectories from the shoe to each seat.
  - 3D stacked clay casino chips color-coded by denomination (`$5` to `$5,000`), Dealer (`D`) puck, and winning 5-card showdown highlights.
  - Synthesized Web Audio casino sound effects (card flick, chip clink, wood check-tap, fold swoosh, all-in thump, win fanfare, elimination toll) with a mute toggle.

- **Code-Gated Private Tables**
  - Host a private table with custom stakes, starting bankroll, and action shot clock to generate a shareable **6-character Access Code**.
  - Players enter the 6-character code in the compact lobby access bar (with live table preview validation) to join.
  - Includes a built-in house table (`ROYALE`) for immediate testing.

- **Complete No-Limit Hold'em Engine & AI Bots**
  - Cryptographically shuffled 52-card deck (`crypto.randomInt`).
  - Full 7-card hand evaluator (Royal Flush down to High Card, including A-2-3-4-5 wheel straights and exact kicker tie-breakers).
  - Proper Dealer button rotation, Small/Big Blinds (including Heads-Up 2-player blind rules), minimum raise tracking, all-in runouts, and accurate multi-way side-pot calculation.
  - Server-side anti-cheat: opponents' hole cards are never sent over the wire until showdown.
  - Optional AI opponents can be added to or removed from any empty seat at any time.

- **Strict `$0` Elimination, Live Bankrolls & Audited Ledger**
  - **Live Bankroll Counter HUD**: Tracks total chips in play, active pot, and every player's real-time stack and net profit/loss.
  - **Strict Elimination**: Players who hit `$0` are eliminated from subsequent hands until a **Table Champion** is crowned (with a one-click tournament reset).
  - **Audited Transaction Ledger**: Every buy-in, blind, call, bet, raise, all-in, pot win, side pot, uncalled return, and elimination is logged sequentially with signed deltas and exact `before → after` balances, filterable by player.

- **Interactive Lounge & Custom Table Emotes**
  - **Hand Rankings Explorer**: Browse all 10 poker hands with live 5-card visual examples and 7-card odds.
  - **Warm-Up Flop Trainer**: Deal practice hands right in the lobby while waiting for friends.
  - **Table & Deck Studio**: Customize your felt color (Emerald, Sapphire, Burgundy, Obsidian) and card back style (Royal Crimson, Obsidian Gold, Emerald Filigree).
  - **Custom Floating Emotes**: Fire preset or custom-built emoji + text emotes live above your seat on the table.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Lucide Icons, Web Audio API |
| **Backend** | Node.js, Express, Socket.IO, TypeScript |
| **Testing** | Vitest |

---

## Project Structure

```text
.
├── shared/
│   └── types.ts                  # Shared TypeScript contracts (table state, cards, ledger, emotes)
├── server/
│   └── src/
│       ├── index.ts              # Express + Socket.IO server & static client host
│       ├── roomManager.ts        # Code-gated rooms, bot turn scheduling, chat & emotes
│       └── engine/
│           ├── deck.ts           # Cryptographically shuffled 52-card deck
│           ├── handEvaluator.ts  # 5-to-7 card Texas Hold'em evaluator
│           ├── pokerTable.ts     # Authoritative game state machine, side pots, ledger & elimination
│           ├── botPlayer.ts      # AI opponent decision engine
│           └── __tests__/        # Unit & multi-bot simulation tests
├── client/
│   └── src/
│       ├── App.tsx               # Socket.IO state wiring, loading screen & theme persistence
│       ├── components/           # PokerTableView, PlayerSeat, PlayingCard, ChipStack,
│       │                         # ActionBar, BankrollHUD, EmoteBar, TableDrawer,
│       │                         # LobbyView, LoungeExplorer, LoadingScreen
│       └── utils/soundEngine.ts  # Synthesized Web Audio casino sound engine
└── render.yaml                   # All-in-one Render deployment blueprint
```

---

## Keyboard Shortcuts (In-Game)

When it is your turn to act:
- `F` — **Fold**
- `C` — **Check** or **Call**
- `R` — **Bet** or **Raise** to the selected slider amount
- `A` — **All-In**

---

## Getting Started Locally

### Prerequisites
- Node.js 20+ and npm

### Installation
```bash
npm install
npm run install:all
```

### Development Mode
Runs the backend (`http://localhost:3001`) and Vite frontend (`http://localhost:5173`) concurrently:
```bash
npm run dev
```

### Production Build & Run
Builds both server and client and serves everything from a single URL (`http://localhost:3001`):
```bash
npm run build
npm start
```

### Run Tests
```bash
npm test
```

---

## Deployment (Render)

This project includes an all-in-one [render.yaml](./render.yaml) blueprint that deploys both the React frontend and the Socket.IO backend together as a single Node web service:

1. Open the [Render Dashboard](https://dashboard.render.com) and click **New → Blueprint**.
2. Connect this GitHub repository.
3. Render automatically installs dependencies, builds both `server` and `client`, and starts the unified server at a single public HTTPS URL.
