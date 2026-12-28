# MICRO ARCADE

**5 tiny games. 0 servers. 1 Worker.**

Five original, one-thumb games that live inside Telegram — and in any modern browser — shipped as one static Vite bundle and one tiny Cloudflare Worker. No VPS, no containers, no cold starts, no bot token in the frontend. Scores are signed by the Worker and stored in Cloudflare D1 for daily and all-time leaderboards.

<p align="center">
  <img src="docs/screenshots/hub-hero.png" alt="MICRO ARCADE hub — 5 tiny games. 0 servers. 1 Worker." width="100%" />
</p>

> **خلاصه فارسی:** «میکرو آرکید» یک مینی‌اپ تلگرامی است با پنج بازی کوچک و متفاوت (کباب‌چی، گردباد کوچک، سوموی جیبی، خفاش پژواک، آرایشگاه پشمی) که کاملاً استاتیک روی Cloudflare Workers اجرا می‌شود؛ فقط یک Worker توکن بازی‌ها را امضا می‌کند، امتیاز را در D1 ذخیره می‌کند و جدول امتیاز روزانه/کل را برمی‌گرداند. بدون سرور، بدون توکن ربات در فرانت‌اند.
>
> **دیپلوی بدون هیچ دستور (فقط با موس):** فایل تک‌فایلی [`dashboard/worker.js`](dashboard/worker.js) را در داشبورد Cloudflare (بخش Edit code همان Worker) آپلود کن، یک دیتابیس D1 بساز و با نام `DB` به Worker وصل کن — تمام. آموزش گام‌به‌گام کامل با راهنمای عیب‌یابی: **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)**.
>
> برای اجرا با ترمینال: `npm install && npm run build && npm run preview`. برای اجرای کامل با بک‌اند: `npm run worker:dev` (یا deploy با Wrangler طبق بخش [Deploy](#deploy-to-cloudflare-workers-static-assets)). راهنمای ساخت ویدیو در [VIDEO_KIT.md](VIDEO_KIT.md).

---

## The five games

| # | Game | Genre | One-liner | Controls |
|---|------|-------|-----------|----------|
| 01 | **KABOB RUSH** — کباب‌چی | Timing | Flip skewers the moment their doneness marker hits the green zone. Both sides perfect = Chef's Kiss bonus. Three hearts, endless orders. | Tap a grill lane · `1` `2` `3` / `A` `S` `D` · `Space` = flip the most urgent skewer |
| 02 | **TINY TORNADO** — گردباد کوچک | Physics / growth | Start as a leaf-sized whirlwind and eat the whole fairground. Chase the goal badge, keep the ×5 chain alive and swallow the Ferris wheel before 50 seconds run out. | Drag / hold · `WASD` / arrows · eats objects once `size ≥ need` |
| 03 | **POCKET SUMO** — سوموی جیبی | Rhythm / reflex | Five rikishi, one ring, one thumb. Tap on the beat for a DOKKOI shove, read the telegraphed opponent shoves and win the tug-of-war. Three salt-bag lives. | Tap anywhere · `Space` / `Enter` |
| 04 | **ECHO BAT** — خفاش پژواک | Reflex / memory | The cave is pitch black until you scream. Every press flips a miniature echo that reveals walls and fireflies for a moment. Three hearts, endless cave. | Hold to flap · `Space` / tap |
| 05 | **WOOLLY BARBER** — آرایشگاه پشمی | Precision / relaxing | Three very fluffy sheep, three specific hairstyles. Clip the wool outside the dotted line, keep everything inside, hit DONE early for a speed bonus. | Drag the clipper · `Space` / `Enter` = DONE |

Every run uses a **deterministic daily seed** derived from the UTC date, so everybody plays the same fairground layout, cave, sumo rhythm and sheep orders on the same day.

<p align="center">
  <img src="docs/screenshots/game-kabob.png" width="49%" alt="Kabob Rush gameplay" />
  <img src="docs/screenshots/game-tornado.png" width="49%" alt="Tiny Tornado gameplay" />
</p>
<p align="center">
  <img src="docs/screenshots/game-sumo.png" width="49%" alt="Pocket Sumo gameplay" />
  <img src="docs/screenshots/game-echo.png" width="49%" alt="Echo Bat gameplay" />
</p>
<p align="center">
  <img src="docs/screenshots/game-woolly-trim.png" width="49%" alt="Woolly Barber trimming" />
  <img src="docs/screenshots/game-woolly-judge.png" width="49%" alt="Woolly Barber judging" />
</p>

### More screenshots

| | |
|---|---|
| ![Persian hub](docs/screenshots/hub-persian.png) | ![Online result](docs/screenshots/result-online.png) |
| Full RTL Persian UI (EN ⇄ FA toggle) | Worker-verified run submitted to D1, daily leaderboard |
| ![Phone](docs/screenshots/mobile-sumo.png) | ![Mobile result](docs/screenshots/mobile-result.png) |
| Full-bleed portrait stage on a phone | Authentic autopilot run (Tornado) + D1 leaderboard |

All screenshots in [`docs/screenshots/`](docs/screenshots/) were captured from the real build with the Worker + D1 running locally.

---

## Why it is different

- **Art direction is warm and editorial, not neon.** Paper cream, ink, saffron, vermilion, sky blue and peach; custom SVG posters for every card; five distinct in-canvas worlds (charcoal grill, storybook fairground, ukiyo-e ring, moonlit cave, mint barber shop). Deliberately nothing like a cyberpunk neon runner.
- **Five genuinely different genres** — timing, physics growth, rhythm duel, blind sonar reflex, precision trimming — sharing one small game host.
- **100% static frontend + one Worker.** `dist/` is ~0.7 MB in total (JS ≈ 225 KB → 68 KB gzip, CSS ≈ 88 KB → 30 KB gzip, self-hosted fonts, zero image assets — every poster and every game frame is drawn with canvas/SVG).
- **No secrets in the browser.** The Worker is the only thing that knows `ARCADE_SECRET`; the frontend never sees a bot token or API key.
- **Graceful everywhere.** Works as a Telegram Mini App, in a normal desktop/mobile browser, and on a dumb static host with no backend at all (local seeds, local scores, local leaderboard, sharing via Web Share/clipboard).
- **Bilingual EN ⇄ FA** with full RTL layout, localized digits/dates and Persian display typography.
- **No image or audio downloads.** Every sound effect, music bed and voice-like synth is generated live with WebAudio; every game frame is Canvas 2D.

---

## Architecture

```text
                         ┌──────────────────────────────────────────────┐
  Telegram Mini App ───▶ │  Cloudflare Worker  (worker/index.ts)        │
  or any browser         │                                              │
                         │  /api/health        status + D1 binding      │
                         │  /api/daily         seeds for all 5 games    │
                         │  /api/run/start     → HMAC one-time token    │
                         │  /api/score         verify → D1 insert → rank│
                         │  /api/leaderboard   daily / all-time top 50  │
                         │                                              │
                         │  everything else → env.ASSETS.fetch(request) │
                         └───────────────┬──────────────────────────────┘
                                         │
                 ┌───────────────────────┴───────────────────────┐
                 ▼                                               ▼
   Static Assets (Vite build in ./dist)              D1 (SQLite) table `scores`
   index.html + hashed JS/CSS + fonts               run_id UNIQUE, indexed by
   run_worker_first: only /api/* hits the Worker    (game, day, score) / player
```

### A run, step by step

1. **Open a game** → `GameHost` asks the Worker `POST /api/run/start {game}`.
   The Worker answers `{ token, day, seed, expiresAt }`; `token` is `base64url(payload).HMAC-SHA256(payload)` containing `{ g: game, d: UTC day, n: random nonce, iat }` and is valid for 30 minutes.
   If the Worker is unreachable (static preview), the client falls back to `localSeed(game, day)` — the exact same FNV-1a hash the Worker uses — and marks the run **offline**.
2. **Play** → the game runs entirely in Canvas 2D through the `MiniGame` interface (`frame`, `pointerDown/Move/Up`, `keyDown/Up`, `resize`, `finish`).
3. **Finish** → the host shows the result sheet: verdict tier, score count-up, stat chips, daily/all-time leaderboard tabs, nickname field, submit, replay, share.
4. **Submit** → `POST /api/score { game, score, token, name, meta }`.
   The Worker verifies the HMAC, token age, game match and score bounds (`0 … MAX_SCORE[game]`), inserts the row into D1 with the nonce as `run_id` (a second submit of the same run hits the UNIQUE constraint → `409 run_used`), then computes the player's live rank among today's unique players (best score per player, case-insensitive).
5. **Leaderboard** → `GET /api/leaderboard?game=kabob&scope=daily|all&limit=10` groups by `lower(player)` and returns each player's best score. Without D1 bound, the Worker still verifies tokens and replies with `persisted: false, source: "preview"`, and the UI falls back to the on-device board.
6. **Replay** → a new `/api/run/start` issues a fresh nonce, so every run can be submitted exactly once.

### Daily seeds

```ts
seed(game, day) = FNV-1a-32(`micro-arcade:${game}:${day}`)   // day = YYYY-MM-DD (UTC)
```

Implemented twice — `src/core/api.ts` (`localSeed`) and `worker/index.ts` (`dailySeed`) — and asserted to match in `tests/worker.test.mjs`.

### Project layout

```text
micro-arcade/
├─ index.html                 Telegram SDK script + boot shell
├─ src/
│  ├─ main.ts                 hub, hash router, modal, i18n/sound toggles, QA bridge
│  ├─ styles.css              design system, hub, game stage, sheets, RTL, responsive
│  ├─ core/
│  │  ├─ host.ts              GameHost: loop, canvas sizing, input, pause/result sheets,
│  │  │                       leaderboard tabs, submit/share, Telegram back handling
│  │  ├─ games.ts             metadata, bilingual copy, palettes, verdict tiers
│  │  ├─ i18n.ts              EN/FA strings, helpers, Persian digits & dates
│  │  ├─ api.ts               health, run start, submit, leaderboard, local fallback
│  │  ├─ store.ts             localStorage progress, personal bests, local boards
│  │  ├─ audio.ts             WebAudio synth: 6 music themes, SFX, clipper buzz
│  │  ├─ posters.ts           inline SVG poster art for the hub cards
│  │  ├─ telegram.ts          defensive Mini Apps SDK wrapper (BackButton, haptics…)
│  │  └─ utils.ts / types.ts  drawing helpers, shared interfaces
│  └─ games/
│     ├─ kabob.ts  tornado.ts  sumo.ts  echo.ts  woolly.ts
│     └─ index.ts             createGame(id, ctx)
├─ worker/index.ts            Cloudflare Worker API + static asset fallback
├─ migrations/0001_scores.sql D1 schema & indexes
├─ wrangler.jsonc             Worker + Static Assets + D1 binding
├─ dashboard/                 zero-CLI edition: worker.js (API + embedded site) + guide
├─ DEPLOY_DASHBOARD_FA.md     full Persian no-command deployment walkthrough
├─ .nvmrc                     Node 22 for Workers Builds / local dev
├─ scripts/
│  ├─ seed-demo.mjs           fills the D1 board with demo rivals via the real API
│  └─ build-dashboard-worker.mjs  builds dashboard/worker.js from dist/ + worker/
├─ tests/
│  ├─ smoke.mjs               90-assertion Playwright E2E (static, no backend needed)
│  └─ worker.test.mjs         38-assertion API integration suite (spawns wrangler dev)
├─ docs/screenshots/          real screenshots used in README & VIDEO_KIT
├─ VIDEO_KIT.md               Persian video/thumbnail/shot-list kit
└─ dist/                      production build (deployable as-is)
```

---

## Quick start

Requirements: Node 20+ (tested on Node 22) and npm. A Chromium binary for the Playwright tests (`CHROME_PATH` can point to any Chrome/Chromium).

```bash
npm install

# 1) Static-only preview (no backend; local seeds + local scores)
npm run build
npm run build:dashboard    # optional: regenerate dashboard/worker.js (zero-CLI upload file)
npm run preview            # http://localhost:4173

# 2) Full local stack with Worker + local D1
npm run db:migrate:local   # creates .wrangler/state/v3/d1 with the scores table
npm run worker:dev         # http://localhost:8787  (serves dist/ + /api/*)

# 3) Optional: seed the local leaderboard with demo rivals
BASE_URL=http://127.0.0.1:8787 npm run seed:demo

# 4) Tests
npm test                   # Playwright E2E against dist/ (auto-detects Chromium, set CHROME_PATH if needed)
npm run test:worker        # API integration tests (starts wrangler dev if none is running)
npm run typecheck          # tsc for app + worker
```

For **hot-reload development**, run `npm run worker:dev` (port 8787) and `npm run dev` (port 5173) side by side; Vite proxies `/api` to `127.0.0.1:8787`.

`wrangler dev` serves directly from `./dist`, so run `npm run build` after changing frontend code. Without a running Worker, `npm run preview` simply shows the offline pill and everything stays playable.

---

## Deploy with zero commands (single-file upload in the dashboard)

**This is the easiest path — no terminal, no Node install, no wrangler.** A single prebuilt file, [`dashboard/worker.js`](dashboard/worker.js) (≈ 0.8 MB, 468 KB gzip), already contains the Worker API **and** every static asset (HTML, JS, CSS, fonts) embedded.

1. Cloudflare dashboard → **Workers & Pages → Create → Create Worker** → name it `micro-arcade` → **Deploy**.
2. Open **Edit code** → open `Explorer` → delete the default `worker.js` → right-click in the file list → **Upload** → pick `dashboard/worker.js` (the file must be named exactly `worker.js`) → **Deploy**.
   The site is already live — in preview mode (the top pill reads `… D1 NOT BOUND`).
3. **Storage & Databases → D1 SQL Database → Create** → name `micro-arcade-db`. No SQL required: the Worker now creates the `scores` table and its indexes itself on first use (`ensureSchema` in `worker/index.ts`), so the `migrations/` step is optional for this path.
4. Worker → **Settings → Bindings → Add → D1 database** → Variable name **`DB`** → choose `micro-arcade-db` → Save/Deploy. Reload the Worker URL: the pill turns green (`WORKER ONLINE · … MS · D1 LIVE`).
5. Recommended: **Settings → Variables and Secrets → Add → Secret** `ARCADE_SECRET`. Optional: BotFather `/newapp` with the Worker URL.

A complete Persian walkthrough with every button name, BotFather steps and troubleshooting is in **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)**. To rebuild the single file after changing the app: `npm run build:all` (runs Vite, then `scripts/build-dashboard-worker.mjs`, which bundles `worker/index.ts` with esbuild and embeds `dist/`).

### Automatic deploys from GitHub (Workers Builds, no local commands)

If you prefer git-push deploys: create the D1 database in the dashboard, paste its `database_id` into `wrangler.jsonc` (edit directly on GitHub), then **Workers & Pages → Create → Import a repository** → pick the repo → Build command `npm run build`, Deploy command `npx wrangler deploy` (`.nvmrc` pins Node 22). Add `ARCADE_SECRET` in the Worker settings afterwards.

---

## Deploy to Cloudflare (Workers Static Assets)

You need a (free) Cloudflare account. One Worker serves both the site and the API.

```bash
npx wrangler login

# 1) Create the D1 database and copy the printed database_id
npx wrangler d1 create micro-arcade-db

# 2) Paste that id into wrangler.jsonc → d1_databases[0].database_id
#    (replace 00000000-0000-0000-0000-000000000000)

# 3) Create the table on the remote database
npm run build
npm run db:migrate:remote

# 4) Recommended: set your own signing secret (never shipped to the browser)
npx wrangler secret put ARCADE_SECRET

# 5) Ship it
npm run worker:deploy
```

Wrangler uploads `worker/index.ts` and the contents of `dist/` (Static Assets). `run_worker_first: ["/api/*"]` means only API requests invoke the Worker function; every static file is served from Cloudflare's edge. `not_found_handling: "single-page-application"` takes care of the hash router and refreshes. `wrangler.jsonc` binds the database as `DB` and the assets as `ASSETS`.

Then open `https://micro-arcade.<your-subdomain>.workers.dev` — the top-right pill should read **“Worker online · N ms · D1 live”** and games will submit to the global board.

> Without `ARCADE_SECRET`, the Worker falls back to a demo signing constant in `worker/index.ts`. Tokens are still one-time and verified, but set your own secret before sharing the URL widely.

### Putting it inside Telegram

No bot token is needed in this project. The frontend loads the official `telegram-web-app.js` script, which works only inside Telegram (in normal browsers it fails silently and the app falls back to browser mode).

1. Talk to [@BotFather](https://t.me/BotFather) → `/newapp` (or `/myapps`) and create a Mini App with your Worker URL (or a custom domain routed to it).
2. Open the Mini App from the bot button. On first launch the SDK calls `ready()`, `expand()`, `disableVerticalSwipes()`, sets the header/background colour and wires `BackButton`.
3. Inside the app: `BackButton` pauses the game, closes pause/result sheets or exits to the hub; `HapticFeedback` fires on flips, pushes, hearts and successes; viewport events trigger a canvas resize; “Share score” uses `openTelegramLink('https://t.me/share/url?…')`; the Telegram first name becomes the default leaderboard nickname.

The same build also runs as an ordinary responsive web app — open it in Safari/Chrome, add it to the home screen, or embed it in any site.

---

## API reference

Base URL: your Worker origin. All responses are JSON (`Cache-Control: no-store`).

| Method | Path | Body / Query | Response (abridged) |
|---|---|---|---|
| `GET` | `/api/health` | — | `{ ok: true, name, version, day, d1: boolean, runtime: "cloudflare-worker", now }` |
| `GET` | `/api/daily` | — | `{ ok: true, day, seeds: { kabob, tornado, sumo, echo, woolly } }` |
| `POST` | `/api/run/start` | `{ game }` | `{ ok: true, game, token, day, seed, expiresAt }` |
| `POST` | `/api/score` | `{ game, score, token, name, meta? }` | `{ ok: true, verified: true, persisted: boolean, rank: number \| null, score, player, day, source: "d1" \| "preview" }` |
| `GET` | `/api/leaderboard` | `?game=kabob&scope=daily\|all&limit=10` | `{ ok: true, source: "d1" \| "preview", day, scope, entries: [{ rank, player, score, day }] }` |

Error codes: `400 bad_request | bad_game | bad_score | score_out_of_range | missing_token | game_mismatch`, `401 bad_token | token_expired`, `409 run_used`, `503 storage_error`, `404 not_found`.

Score ceilings (`MAX_SCORE`): `kabob 500 000`, `tornado 120 000`, `sumo 80 000`, `echo 80 000`, `woolly 2 000`.

Names are stripped of control characters and `<>`, collapsed and capped at 14 characters. Example session:

```bash
BASE=http://127.0.0.1:8787
TOKEN=$(curl -s -X POST $BASE/api/run/start -H 'content-type: application/json' -d '{"game":"sumo"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
curl -s -X POST $BASE/api/score -H 'content-type: application/json' \
  -d "{\"game\":\"sumo\",\"score\":3891,\"name\":\"Arman\",\"token\":\"$TOKEN\"}"
# → {"ok":true,"verified":true,"persisted":true,"rank":1,"score":3891,"player":"Arman","day":"…","source":"d1"}
curl -s "$BASE/api/leaderboard?game=sumo&scope=daily"
```

### D1 schema (`migrations/0001_scores.sql`)

```sql
CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL UNIQUE,      -- token nonce: one accepted submission per run
  game TEXT NOT NULL,
  player TEXT NOT NULL,
  score INTEGER NOT NULL,
  meta TEXT,                        -- optional JSON stats blob (≤ 600 chars)
  day TEXT NOT NULL,                -- UTC day the run belongs to
  created_at TEXT NOT NULL
);
CREATE INDEX idx_scores_game_day   ON scores (game, day, score DESC, created_at ASC);
CREATE INDEX idx_scores_game_score ON scores (game, score DESC, created_at ASC);
CREATE INDEX idx_scores_player_day ON scores (game, day, player);
```

Ranking = `COUNT(DISTINCT lower(player) with a better best score) + 1`, where “best score” is the maximum per player in the requested scope (today, or all-time).

The Worker also applies this schema lazily on first use (`ensureSchema`, `CREATE TABLE/INDEX IF NOT EXISTS`, cached per isolate), so the single-file dashboard edition works on a brand-new empty D1 database without any manual SQL. The migration file remains the explicit, reviewable source of truth for CLI deploys.

---

## Fair play & security notes (honest version)

What this Worker **does** enforce:

- Runs must start with `POST /api/run/start`; each token is HMAC-SHA256 signed, bound to one game and one UTC day, expires after 30 minutes, and carries a random 96-bit nonce.
- Each token can be spent once (`scores.run_id UNIQUE` → `409 run_used`), so replaying a submitted request does nothing.
- Scores must be finite numbers inside per-game bounds; names are sanitized; leaderboards group by player case-insensitively and take each player's best score, so a bad run never lowers a good one.
- No secret ever reaches the client. Set `ARCADE_SECRET` with `wrangler secret put` so only your Worker can mint tokens.

What it **does not** do (by design, for a casual arcade):

- The score is computed in the browser after a genuine signed start. A determined attacker with devtools can craft a token request and then POST a fabricated score inside the allowed bounds. Tokens prove *“this run started less than 30 minutes ago and has not been submitted before”*, not *“this exact score was earned”*.
- `initData` from Telegram is not validated server-side (that would require a bot token as a Worker secret). Leaderboards are therefore nickname-based, not authenticated identities.

If you ever need competitive integrity, the natural next steps are: verify `Telegram.WebApp.initData` HMAC with the bot token, submit input logs / seeded replays and re-simulate on the Worker (the games are deterministic), and add per-`initData.user.id` rate limits or Cloudflare WAF rules. For a fun daily arcade with friends and a video demo, the current model is a deliberate, clearly documented trade-off.

Other robustness details: Worker handlers never throw raw errors to the client (JSON `500 worker_error`), all Telegram SDK calls are wrapped in `try/catch` and are optional, the frontend times out fetches (2.6–6 s) and falls back silently, and `localStorage` failures never block play.

---

## Telegram & browser feature matrix

| Capability | In Telegram | In browser | Static host (no Worker) |
|---|---|---|---|
| All five games, audio, pause/result sheets | ✅ | ✅ | ✅ |
| Daily seeds | ✅ Worker seed | ✅ Worker seed | ✅ same FNV-1a seed computed locally |
| Run token + D1 submit | ✅ | ✅ | — (submit disabled, “Local run”) |
| Leaderboard | D1 daily + all-time | D1 daily + all-time | on-device local board |
| Back button | Telegram `BackButton` + on-screen button | on-screen button, `Esc` | on-screen button, `Esc` |
| Haptics | `HapticFeedback` | `navigator.vibrate` where supported | same |
| Share | `openTelegramLink` → t.me share | Web Share API → clipboard fallback | Web Share / clipboard |
| Nickname default | Telegram first name | “Player” / «مهمان» | same |
| Theme chrome | header/background colours per screen | `<meta name="theme-color">` | same |

### Hidden QA helpers

- **`B` key** toggles an autopilot in **Kabob Rush** (flips every skewer in the perfect window), **Tiny Tornado** (collects the best reachable snacks), **Pocket Sumo** (taps on the beat) and **Echo Bat** (auto-flaps safely). Handy for recording B-roll and for tests; there is no UI hint for it.
- `window.__MICRO_ARCADE__` exposes `getState()`, `getStore()`, `getHealth()`, `openGame(id)`, `qaFinish(score)`, `qaAutoShear()` — used by the smoke suite and the video capture scripts.

---

## Testing

```bash
npm run build
npm test                    # 90 checks, ~35 s, no backend required
npm run test:worker         # 38 checks against a live/local Worker + D1
npm run typecheck
```

- **`tests/smoke.mjs`** boots a throwaway static server on `dist/` (so `/api/*` is absent on purpose), launches headless Chromium through `playwright-core`, blocks `telegram.org` to prove the app survives a missing SDK, and walks the real UI: hub, modal, EN⇄FA switch, sound toggle, every game via its card, keyboard + pointer input, autopilot, pause/resume, replay, result sheets, local leaderboard, personal-best persistence across reloads, deep links, phone-portrait full-bleed layout, phone-landscape fit, and “no console errors”. Set `SMOKE_SHOTS=/tmp/shots` to save every screenshot it takes.
- **`tests/worker.test.mjs`** talks to `http://127.0.0.1:8787` (starting `wrangler dev` by itself if nothing is listening; run `npm run db:migrate:local` once first). It covers health, seed determinism vs. the frontend formula, token format/TTL/uniqueness, tampered tokens, wrong-game tokens, out-of-range and non-numeric scores, duplicate-token rejection (`409`), rank math with two players and repeated runs, case-insensitive grouping, leaderboard ordering/limits, name sanitization, API 404s, and that static assets are served with the right content type.

The Playwright browser is auto-detected (`CHROME_PATH`, then `~/.cache/ms-playwright/chromium-*`, then system Chrome/Chromium). Only `playwright-core` is needed — no browser download during `npm install`.

The generated `dashboard/worker.js` was verified the same way: served by `wrangler dev` on an **empty** local D1 (schema auto-created, `tests/worker.test.mjs` passes against it), full online play→submit→leaderboard→replay flow in Chromium, embedded fonts/CSS/JS served with the right MIME types, SPA fallback for extension-less paths, `404` for missing hashed assets, and graceful preview mode (`D1 NOT BOUND`) with no database binding.

---

## Customising

- **Add a game:** create `src/games/mygame.ts` implementing `MiniGame` (see `src/core/types.ts`), register it in `src/games/index.ts`, add metadata/palette/verdicts in `src/core/games.ts`, add the id to `GAME_IDS` and `MAX_SCORE` in `worker/index.ts`, and draw a poster in `src/core/posters.ts`.
- **Tweak balance:** constants live at the top of each game file (`ORDER_TIME`, `CYCLE`, `PERFECT_LO`, `MAX_SCORE`…).
- **Theme:** all colours are CSS custom properties in `src/styles.css` plus the per-game `palette` objects.
- **Persian copy:** `src/core/i18n.ts` and the `Localized` pairs in `src/core/games.ts`.

---

## Known limits

- Scores are client-computed (see [Fair play](#fair-play--security-notes-honest-version)). Treat global boards as friendly, not tournament-grade.
- Leaderboards show the top 50 via the API (the sheet renders the top 8). There is no pagination or “my rank” lookup beyond the rank returned at submit time.
- D1 storage of optional `meta` is capped at 600 characters and is not displayed.
- Tested in Chromium (Playwright, software GL) and with a stubbed Telegram WebApp in the same engine; it has not been profiled on a physical iOS/Android Telegram client in this workspace.
- Only two languages (EN/FA) and no service-worker offline cache (the static bundle is small enough to load fast; add one if you need true offline).

---

## Credits & license

Code MIT — see [LICENSE](LICENSE). Fonts (Bricolage Grotesque, Space Grotesk, DM Mono, Vazirmatn) are bundled locally through `@fontsource*` packages under the SIL Open Font License. No third-party runtime code ships except the official Telegram Mini Apps SDK loaded from `telegram.org` inside the HTML shell.
