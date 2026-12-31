# Changes in v2 (12 Nov 2026)

- Hustle condition applied once (the worn multiplier was effectively ×0.575 before, not ×0.25 as first written).
- Offline cliff: a plot that reaches Critical stops earning but keeps uncollected cash.
- Saves, rent, PvP and ranked are checked on the server; public profiles replace open save reads.
- customs_insider and fuel_siphoner trait texts now work.
- /dev phone + one-time-code sign-in; low-poly character restyle; dark/light theme.

# Changes in 1.0.2 (Multiplayer Mercenary Market, Real Player Leaderboards, Offline PvP Raids, Street Comms)

## Multiplayer & Real Player Features
- **Live Mercenary Market (Firestore `crew_market`):**
  - "Rent Out" button in the Crew tab allows players to list idle crew members on the live market for customizable durations (1–24h) and prices.
  - The Merchant market displays real crew members listed by other players across Accra.
  - Recruiting another player's crew automatically deposits the rental payment into the owner's Firestore account and moves the crew member directly to the renter's roster.
  - Owners claim rental earnings on launch/visit with clear ledger receipts.
- **Real Player Leaderboards (`/users` Firestore sync):**
  - Replaced NPC-dominated leaderboards with real registered player rankings sorted by net worth, power, and season points.
  - Added live online/offline indicators and real player badges.
- **Offline Compound Raids (PVP):**
  - Added a dedicated "Offline Player Raids (PVP)" tab under Rivals.
  - Allows scouting and raiding real players who are offline without active defense shields.
  - Breaching compounds seizes up to 15% of their stashed dirty cash and places defenders under a 2-hour peace shield to prevent farming.
- **Real-Time Street Wire & Crew Requests (Firestore `chats`):**
  - Added encrypted district chat and specialized crew requests in the Merchant hub.
  - Players can request specific crew archetypes (Hacker, Enforcer, Driver, Infiltrator) with 1-click "Rent Out Crew" responses from other bosses.

# Changes in 1.0.1 (code review fixes)

## Security
- **Test Tools no longer on by default.** `vite.config.ts` used to default `VITE_ENABLE_TEST_TOOLS` to `true`, so any
  build that forgot the variable shipped every cheat. Now: ON for `npm run dev` and `npm run build:test`, OFF for
  `npm run build`. The env var still overrides.
- **Shop no longer gives everything free in release builds.** The "test purchase" buttons now exist only in test
  builds; release builds show a "coming soon" card. Test purchases also update the store properly.
- **Betting:** `force_outcome` and `vip` payload fields are ignored unless it is a test build.
- **Ad rewards:** "double" and "restock" are once per day (the flags existed but were never enforced);
  extra heist slots from broadcasts are capped at 3 per day (`AD_HEIST_SLOT_MAX_PER_DAY` in `gameEngine.ts`).
- **PvP:** the engine uses its own power value instead of trusting a client-supplied `power`.
- **Save import:** size limit (5 MB), structure check, current save copied to a backup slot first, and the import goes
  through the normal signature check and sanitising in `load()`.
- **Dev server:** removed `allowedHosts: true` (it disabled Vite's DNS-rebinding protection).
- **Repo hygiene:** removed the 39 public phone screenshots in `public/assets/aistudio/`, `.emergent/`,
  `.gitconfig`, `.screenshots/` and the unused, fake-success `PayCallback` page.
- `security.ts` now says plainly that the save signature is a deterrent only (the salt ships in the client bundle,
  unsigned saves are accepted). Real protection needs a server.

## Bugs
- **Taps were paid twice** (once optimistically in the store, once by the engine's `tap` action). Fixed.
- **Multi-tab data loss:** removed the `storage` listener that made two open tabs overwrite each other.
- **Valid saves could be wiped** when a signature check or parse failed. They are now moved to
  `uw_offline_player_v2_backup`.
- **Failed actions reloaded the whole save** (`load()` on every "not enough cash"). Now only an optimistic edit is
  reverted. The engine also now runs on the real previous state, not on the optimistic copy.
- **Notification permission** is requested on the first tap, not at page load.
- **PvP odds** now depend on your real power and on the chosen target's power (clamped to +/-15%).
- **BigInt crashes:** fractional rival-launder amounts, and `Infinity` stakes in offshore wash / Kingpin tables.
  `street_launder` can no longer overdraw above 2^53.
- **Mercenary market:** renting a vanished listing or a failed rent/cancel used to show a success toast. Listing
  validates price/hours and refuses busy, injured or loaned crew.
- **Mock API:** leaderboard rank is computed (was always 3rd); season id/end follow the real calendar month (was a
  hard-coded "2026-11" that never ended); PvP targets are stable per day instead of re-rolling on every refresh;
  fabricated retention analytics removed.
- Market and Shop handlers no longer mutate store state in place.

## Build / dependencies
- Removed 33 packages' worth of unused shadcn components (only `dialog.jsx` is used) that imported packages missing
  from `package.json`.
- Removed `@rollup/rollup-linux-x64-gnu` (breaks `npm install` on Mac, Windows and ARM), plus the unused
  `canvas-confetti` and its types.
- Added `build:test` script, `engines.node`, `src/vite-env.d.ts`.
- `tsconfig.json`: dropped `baseUrl` (removed in TypeScript 7) and fixed the remaining type errors, so
  `npm run lint` passes.
- Service worker is now registered (it never was). Fonts hosts are matched exactly, partial (206) responses are not
  cached, cache version bumped to `v2`.
- `index.html` links the web manifest and icon.

## Known limits (not changed)
- No `package-lock.json` is committed; `npm install` will create one. Commit it.
- No Content-Security-Policy yet. It needs testing against the Draco wasm decoder and three.js blob URLs.
- `gameEngine.ts` is one 9,000-line file with `strict: false`; cash maths still uses `Number` in a few places.
- Everything is client-side: saves can always be edited by a determined player.
