# Gangster Empire Alpha-1 v2 (Underworld Empire: Accra Edition)

A mobile-first idle crime strategy game set in a fictional Accra underworld (Dockside, Market Circle, Zongo Lanes, Osu Strip, Hills Estate, Kejetia Junction).

## Core Features & Business Logic
- **Dirty vs Clean Cedis (GH₵)**: Run street hustles for dirty cedis, then launder through legitimate business fronts (chop bars, MoMo kiosks, trotro fleets, night clubs).
- **Heat System (Tiers 1–5)**: From Police Patrol to National Bureau. Heat increases laundering fees and raid frequency; cool it down with bribes, lying low, or retaining a lawyer.
- **Crew & Role-based Heists**: Recruit and train Enforcers, Hackers, Drivers, and Infiltrators with distinct traits and flaws. Launch heists with tactical approaches (balanced, quiet, loud, smart) and equipment prep.
- **Blocky pixel 3D**: the 3D street is the main empire view (automatic 2D list fallback when WebGL is missing or the phone is low end), a 3D pixel fight scene, and a blocky Locker character showing every equipped slot.
- **Turf & AI Rival Syndicates**: Battle rival syndicates (Kpakpa Crew, Zongo Lions, Osu Silk Syndicate, Junction Kings). Survive raid countdowns with fortifications and compound defenses.
- **Weed / Herbal Farm**: Purchase plots, cultivate high-yield strains (Kumasi Wee, Osu Kush, Forest Shrooms), harvest, and distribute for clean cash.
- **Black Market & Weapon Upgrades**: 20+ street weapons with stat modifiers and +5 level upgrade paths.
- **Street Pass & Seasons**: 30 tiers of seasonal rewards and daily contracts with streak multipliers.

## v2 layout (one server, three parts)

| Path | What | Who |
|---|---|---|
| `/` | The public game. Sign in with Google, email/password or as a guest. Test Tools are **not in this bundle**. | Players |
| `/dev` | Tester app: the same game built with Test Tools on. Saves go to `dev_users`, never mixed with real players. Protected by a server login. | Testers |
| `/api` | Authoritative multiplayer API (crew rentals, rent payouts, PvP raids). Checks the Firebase ID token for every call. | The game |

See [docs/V2-REPORT.md](docs/V2-REPORT.md) for every v2 fix and the test results.

## Run locally

Needs Node.js 20+.

```bash
npm ci
npm run dev                        # game on http://localhost:3000 (Vite), API proxied to :3001
STORAGE_ADAPTER=memory PORT=3001 npm start   # API + /dev in another terminal (memory storage, local only)
npm test                           # engine + server tests
npm run build && npm start         # production build of game, /dev app and server engine, served on $PORT
```

## Environment (server)

| Variable | Needed for | Notes |
|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT_B64` / `FIREBASE_SERVICE_ACCOUNT` / `/etc/secrets/firebase-service-account.json` | `/api` multiplayer | Service-account key from Firebase console (mounted as a secret file at `/etc/secrets/firebase-service-account.json`, pointed to via `FIREBASE_SERVICE_ACCOUNT_FILE`, or provided via env var). Without it the server falls back to local file storage. |
| `FIREBASE_PROJECT_ID` | `/api` | `gen-lang-client-0101075799` (defaults from service account or `firebase-applet-config.json`). |
| `FIRESTORE_DATABASE_ID` | `/api` | The named Firestore database (defaults from `firebase-applet-config.json` when using the configured project). |
| `DEV_TESTERS` | `/dev` | `name:scrypt$...` pairs, comma separated. Make one with `npm run hash-password -- <name> <password>`. |
| `DEV_SESSION_SECRET` | `/dev` | Random string, 24+ characters. |
| `DEV_ACCESS_CODE` | `/dev` access | Testers enter this code before phone sign-in (`/dev/phone`) or name sign-up (`/dev/signup`). Unset = both off. |
| `DEV_OTP_ECHO` | `/dev` phone codes | Default on: the one-time code is shown on screen (no SMS). Set `0` when a real SMS sender is added. |
| `STORAGE_ADAPTER=memory` | tests only | In-memory storage, lost on restart. |

Tester passwords never appear in the game bundle; only their scrypt hashes live in the server env.

## Tech Stack
- React 19 + TypeScript
- Vite
- Tailwind CSS
- Zustand
- Three.js + @react-three/fiber
- Lucide React & Sonner
