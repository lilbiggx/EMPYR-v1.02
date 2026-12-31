# Gangster Empire Alpha-1 v2: fix report

Built from `lilbiggx/GANGSTER-EMPIRE-Alpha-1` (HEAD `e03e856`). Every decision from Kwaku's ten answers and every item
on Wakiki's fix list (`ge-alpha1-audit-report/REPORT.md`) is listed below with where it was fixed.

## Test results

| Suite | Alpha-1 | v2 |
|---|---|---|
| Wakiki's suite (`REPO=… npm test`, 220 tests) | 49 failing / 171 passing | **3 failing / 217 passing** (all 3 explained below) |
| Wakiki's smoke (`npm run smoke`, 3,236 action calls) | 4 invariant problems (negative cash from `pvp_raid_loot`, `pass_claim`) | **0 problems** |
| v2 suite (`npm test`: 40 engine + 10 server tests) | n/a (written for v2) | **50 / 50 pass** |
| `npm run lint` (tsc) | pass | pass |
| `npm run build` | pass | pass (game, `/dev` app, server engine) |

### The 3 remaining Wakiki failures

| Test | Why it still fails | Status |
|---|---|---|
| `[FT customs_insider]`, `[FT fuel_siphoner]` | The test puts the manager on an okada hustle. The trait text limits them to container/harbour and fuel businesses, and v2 applies them only there (×1.45 and ×1.5). | Test doesn't match the description. Engine follows the description. |
| `[TRAIT ghost_step]` | The test gives every crew member one shared `traits` array. At level 30 the game adds random traits to it, so the "ghost" crew also got `loose_cannon` (heat ×1.25) and the "control" crew got `ghost_step`. The engine applies −20% correctly (Ghost Step's own test with fixed traits passes). | Test harness issue. |

## Kwaku's 10 decisions

1. **Test Tools only in `/dev`.** The `__GE_TEST_TOOLS__` build flag decides it; the public bundle has no Test Tools code (checked: no `TestToolsPanel`, `runTestTool`, `testerPassHash`). `devMode.ts` no longer turns tools on at runtime and value overrides are ignored outside `/dev`.
2. **In-game tester login removed** (in-game 727 code, base64 passwords, tester modal). Testers sign in at `/dev/login` only, checked on the server. Old tester data in localStorage is wiped on start. See "/dev tester accounts" below for the access-code sign-up.
3. **Complete all builds costs cash** (rush price through the ledger), is blocked if you can't afford it, and the button shows the price. Includes land builds.
4. **Hustle wear kept exactly as is** ("by design, kept per Kwaku"): an unmanaged plot still loses 12% condition per hour. **Update (11 Nov):** Kwaku decided the double-applied condition multiplier should be fixed even though offline income changes; see below.
5. **13 traits + 2 flaws work as described**, each with a test (stat bonus and special effect).
6. **Statement shows an "Other (unaccounted)" line** for money the ledger can't explain.
7. **3D city is the main empire view** ("Your Street": 8 land lots, 8 fronts, cars and walkers, tap a lot to manage it). The 2D list appears only automatically (no WebGL, ≤2 CPU cores or ≤1 GB memory, or a 3D error).
8. **Old 2D fight canvas removed.** New 3D pixel fight scene, same battle logic. Low cost: low pixel ratio, 30 fps cap, renders only on demand and pauses off screen.
9. **Locker character is blocky pixel** with every slot shown (hat, jacket, hood, shorts, stripes, melee/primary/secondary weapons, chain, shades, beard, bald).
10. **Sign-in: Google, email/password (with verification and reset) or guest.** Guests can link Google or email and keep their progress. Guests go through the same server token check and rules.

## Wakiki's fix list

| Item | Fix |
|---|---|
| `firestore.rules` 19-20: public reads and open update | Rewritten: sign-in required to read; players write only their own doc; server-owned fields (rent payouts, PvP cooldown, raid results) can't be changed by players; no tester branches; emails/passwords refused; listings can't be edited by others; raids are server-only. `dev_users` follows the same rules. Emails are no longer stored in profiles. |
| Any email sign-up counts as a tester | `isTesterUser()` now only follows the `/dev` build flag. |
| devMode had Test Tools on in production | Fixed (decision 1). |
| Server trusted client numbers | Heist odds computed by the engine (`heistChance`, `payload.pct` ignored). Raid loot: computed on the server from both stored saves, capped at 150,000, 2h cooldown, size check. Rent: price read from the stored listing; payouts only through the server credit. Ranked clash: the engine sets opponent power (95-115% of yours). Item prices: the engine prices `buy_item_effect` itself. |
| `pass_claim` tiers | Integer, 1-30, reached; cash recorded. Cash can never go below 0 (`addCash` clamps, `sanitizePlayer` on every tick). |
| `shadow_forex` / `bullion_van` ids | Fixed. |
| Hustle condition applied twice | **Fixed (Kwaku's decision, 11 Nov).** The multiplier is applied once, inside `hustleRate`, using the plot's own condition. `totalRate` (online) and `accruedPlot` (offline/collect) no longer multiply by it again. The rate shown on the hustle card now equals what is actually paid. |
| Black market numbers | Burner, energy, feast and heat items use the advertised values; dog max 10. Spikes and dog need an active raid (no longer used up for nothing). Scanner and plates last until the heist ends (up to 7 days). Plates' −80% heat rounding fixed (5 × 0.2 was rounding to 0). |
| greedy_eyes | +20% of the daily rate, not +20. |
| 7 front traits | `hustle_plug`, `tech_whiz`, `customs_insider`, `loan_shark`, `fuel_siphoner`, `grease_monkey` (0.40), `bookkeeper` (+15% clean when laundering) now apply. |
| Resold luxury kept its effect | Selling removes it; only items with count > 0 count. |
| Morale 0 counted as high | `?? 85` instead of `|| 85` (19 places). |
| Commander didn't raise Power | Adds commander level × 4 per free crew member, plus luxury power. |
| Vault 10k vs advertised 5k | **Set to 5,000 per level**, matching the advertised text and the code's own comment ("+5,000"). |
| heist_ad_slot | 3 per day. |
| Prep cost shown as income | Recorded as spending. |
| Rivals page never finished loading | Player-target fetch returns at once when signed out and gives up after 8s. Page now reaches network idle in about 1s. |

## Other fixes from the first audit

Cooldown bug, starting-cash ledger, `SAVE_KEY` import in the Test Tools panel, round badge overlap in the fight playback, removed `allowedHosts`, service worker skips `/dev`, Rivals/market writes no longer touch other players' documents from the browser.

## Screenshots (390×844, headless Chrome)

Sign-in `01-signin`, email form `02-signin-email`, `/dev` login `03-dev-login`, 3D street `05-empire-city3d`, lot sheet `06-city-lot-sheet`, blocky Locker character `07-locker-builder`, Rivals (loads) `07-rivals`, statement `07-statement`, 3D pixel fight `09-fight-scene-a`, low-end automatic list fallback `11-empire-lowend-fallback-list`, live Render sign-in `12-live-signin`. All in `docs/screenshots/`.

## Hustle condition fix: what changes (Kwaku's decision, 11 Nov)

Condition used to be applied twice (`hustleRate` × condition, then × condition again in `totalRate` and `accruedPlot`).
Now it is applied once. Wear itself is unchanged (−12% condition per hour on an unmanaged plot, before and after).

Example: Okada Parcel Runs (base GH₵10/min), no perks or managers. Online and offline use the same rate.

| Condition (tier, multiplier) | Before: per min, 1 h, 12 h offline | After: per min, 1 h, 12 h offline | Change |
|---|---|---|---|
| 100% (Pristine ×1.15) | 12, 720, 8,640 | 11, 660, 7,920 | −8% (was ×1.3225, now ×1.15) |
| 75% (Operational ×1.0) | 10, 600, 7,200 | 10, 600, 7,200 | none |
| 40% (Worn ×0.5) | 5, 345, 4,140 | 5, 300, 3,600 | about −13% (was effectively ×0.575, now ×0.5) |
| below 25% (Critical ×0) | 0 | 0 | none (still shut down) |

Before the fix, the hustle card showed 11/min (Pristine) and 5/min (Worn) but paid more. Now the card matches what is paid.

**Correction (Wakiki's retest):** an earlier version of this table and the f15d50c commit message said the worn multiplier was ×0.25 (0.5 × 0.5). That was wrong. In real play the second multiplier came from the legacy per-hustle condition, which normally sits at 100% (×1.15), so a worn plot was effectively paid ×0.5 × 1.15 = **×0.575**, not ×0.25. The worn row above is corrected.

## /dev tester accounts (Kwaku's request, 11 Nov)

- **Self sign-up with an access code.** At `/dev/signup` a tester enters the access code, then picks a tester name (3-24 characters: a-z, 0-9, `_`, `-`) and a password (10+ characters, typed twice). The account is created and signed in straight away; afterwards they sign in at `/dev/login` with name + password.
- **Where the code lives:** Render env `DEV_ACCESS_CODE`. If it is unset, sign-up is **off** (`/dev/signup` answers 404). Change the value in Render to rotate it; existing accounts keep working.
- **Where accounts live:** Firestore `dev_testers/{name}`, written only by the server through the Admin SDK. Only `{name, hash, createdAt}` is stored, with the password as a scrypt hash. `firestore.rules` denies every client read and write on `dev_testers`. No public doc, no env.
- **Lockout:** 5 wrong access codes or wrong passwords per IP in 15 minutes locks that IP out of both forms until the window passes (even with the right code or password).
- **Env accounts still work:** `DEV_TESTERS` logins are unchanged, and sign-up can't take an env tester's name.
- **Delete:** a signed-in sign-up tester can delete their own account with `POST /dev/account/delete`; the session stops working at once. Kwaku can also delete docs in the Firestore console.
- Session: HMAC-signed HttpOnly, SameSite=Strict, Secure cookie, 12 hours (`DEV_SESSION_SECRET`).

## Offline cliff (Kwaku's decision, 12 Nov)

Uncollected hustle cash is no longer wiped. When an unmanaged plot hits Critical (about 6 h 15 min after Pristine) or the offline time limit, it **stops earning**, but everything earned up to that point stays collectable, online and offline.

- Earnings are now banked piece by piece across the condition tiers as the plot wears (Pristine ×1.15 down to 85%, Operational ×1.0 down to 50%, Worn ×0.5 down to 25%, then 0). Before, a long gap was paid at a single tier.
- Okada example (GH₵10/min base, starting Pristine): 1 h away = 660, 4 h = 2,475, 6 h = 3,125, 6 h 10 = 3,175, **6 h 15 = 3,200, 6 h 20 = 3,200, 8 h = 3,200, 10 h = 3,200** (before the fix, 6 h 20+ collected 0).
- Tests: "380 min returns at least what 370 did", "8 h and 10 h collect the same", "online minute ticks ≈ one offline tick over 7 h".

## Wakiki's retest fixes (12 Nov)

| Item | Fix |
|---|---|
| HIGH rent loop | `/api/market/rent` now charges the renter on the server, from the renter's server-checked save, inside the same transaction that pays the owner. No save or not enough cash = no rental (402). Returning early sends the crew home but the listing stays rented until the contract ends, so rent → return → rent can't loop. One owner can be paid at most 20 rents a day. Owners can't delete a listing while it is rented (rules). The client can no longer rent another player's crew offline or when the server is down. |
| HIGH raid trust | Every cloud save goes through `POST /api/save` (server/saveGuard.mjs): sanitise + clamps (level, crew count, stats), charges the save still owes (rent, PvP losses) are applied, and the server keeps its own **verified power and defence** in `server_state` (no client access). They start capped at 1,500 and can grow at most 25% + 150 per hour. PvP and ranked use only these verified values; PvP is limited to defenders between 0.5× and 2.5× your verified power. Clients can no longer write user docs at all (rules). |
| MEDIUM open reads | Each player can read only their own full save. Everyone else sees a small public profile in `profiles` (name, district, level, verified power/defence, vault size, dirty cash, season points, shield), written by the server. Leaderboard and PvP targets read profiles. |
| MEDIUM ranked on client | `POST /api/ranked/clash` decides the clash on the server from verified power (95–115% opponent band, 45 s server cooldown). The engine applies the server's result. Season points from other sources are rate limited (300/h) on save. |
| MEDIUM win alert | Rivals hit toasts go through the battle gate (shown when the fight scene closes). The archrival crisis no longer reveals outcomes when you pick; its toast is gated too. |
| Dead trait text | customs_insider "−50% heat": collecting Container Skim / Harbour cash now raises half the heat. fuel_siphoner "zero fuel waste": the Fuel Siphon Ring doesn't wear down and isn't damaged by rival sabotage while they run it. Both tested. |
| Quota | Cause confirmed in the Render logs: `8 RESOURCE_EXHAUSTED … Free daily write units per project (free tier database)`. The PvP call at 23:54 only hit a quota that was already used up. The database is shared with the original Alpha-1 app (same Firestore database id), so its players also use the same free quota. Cuts: the startup self-check is read-only (it wrote a doc on every restart), the health check pings at most every 5 min, cloud saves every 2 min instead of 30 s and skipped when nothing changed, the public profile is only rewritten when it really changes (or every 10 min), PvP/leaderboard lists are cached for 5 min, and the extra "test connection" read on each sign-in is gone. No polling loops hit Firestore. Billing was not enabled. |
| Ranked comment | Now says 95–115%, matching the code. |
| Wakiki's 4 corrected tests | Added to the shared suite (`tests/03`, `tests/04`): 224/224 pass. |

**Firestore rules must be published** (Firebase console → Firestore → Rules, paste `firestore.rules`) for the client-side limits to take effect. The server-side checks work without it.

## /dev phone sign-in (Kwaku's request, 12 Nov)

Works like the XO app sign-in, but on the game's own server, Firestore and session secret:

1. `/dev` sends you to `/dev/phone`. Enter the tester **access code** (`DEV_ACCESS_CODE`, 727) and your Ghana mobile number.
2. You get a 6-digit one-time code. There's no paid SMS: in dev mode the code is shown on screen (turn that off with `DEV_OTP_ECHO=0` once an SMS sender exists).
3. Enter the code and you are in. The first sign-in creates the account automatically.

- Codes live in server memory only, expire after **5 minutes**, allow **5 tries**, one new code per 30 s, 5 codes per number per hour and 20 per device per hour. Wrong access codes and wrong one-time codes also count towards the 5-per-15-minutes IP lockout.
- Accounts: Firestore `dev_phone_testers/{id}`, where the id is an HMAC of the number. The full number is not stored, only its last 4 digits. Server-only (rules deny clients).
- "Sign out" and "Delete account" are in the red tester banner. The old name + password accounts (`DEV_TESTERS` and `/dev/signup`) still work from `/dev/login`.

## Character restyle (Kwaku's request, 12 Nov)

City pedestrians, fight/raid fighters and the Locker use a new low-poly character in the spirit of Valheim (style only, nothing copied): broad tapered torso, faceted head and jaw, jointed arms and legs (elbows, knees), flat shading with a subtle noise texture, and eased animation (walk with knee bend and torso twist, idle breathing and weight shift, wind-up → strike → recover attacks, blended pose changes). Colours come from the same look/gear as before. Still light for low-end phones: shared low-segment geometry, one material per colour, no skinning or shadows; the low-end 2D fallback is unchanged. Character close-ups get a front fill and rim light; the Locker has a lit backdrop.

Before: `docs/screenshots/restyle/before-07-locker-builder.png`, `before-09-fight-scene-a.png`, `before-06-city-lot-sheet.png`.
After: `after-07-locker-builder.png`, `after-09-fight-scene-a.png`, `after-10-fight-scene-b.png`, `after-05-empire-city3d.png`.

## Dark / light theme (Kwaku's request, 12 Nov)

Sun/moon button in the top bar and the toggle in Settings. Dark (the current look) is the default. The choice is saved on the device and applied before first paint (no flash), on `/` and `/dev`. Light mode keeps gold, red and green (gold and green darkened to stay readable on white); 3D scenes stay dark. Screens: `after-20-light-empire.png`, `after-21-light-settings.png`.
