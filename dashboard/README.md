# `dashboard/worker.js` — the zero-CLI edition

One self-contained Cloudflare Worker file (≈ 0.8 MB) that contains **everything**:

- the full API (`/api/health`, `/api/daily`, `/api/run/start`, `/api/score`, `/api/leaderboard`)
- the whole static frontend, embedded: HTML, hashed JS/CSS, fonts and favicon (fonts are base64, decoded on first request)

Use this when you want to deploy **without a terminal** — just upload `worker.js` in the Cloudflare dashboard.

## Deploy in 4 UI steps

1. **Workers & Pages → Create → Create Worker** → name it `micro-arcade` → **Deploy**.
2. Open **Edit code** → `Explorer` → delete the default `worker.js` → right-click → **Upload** → choose this `dashboard/worker.js` → **Deploy**. (The file must be named `worker.js`.)
3. **Storage & Databases → D1 SQL Database → Create** → name `micro-arcade-db`. No SQL needed: the Worker creates the `scores` table and indexes itself on first use.
4. Worker → **Settings → Bindings → Add → D1 database** → Variable name **`DB`** → select `micro-arcade-db` → Save/Deploy.

Reload the Worker URL: the status pill turns green (`WORKER ONLINE · … MS · D1 LIVE`) and scores now land on the global board.

Optional: **Settings → Variables and Secrets → Add → Secret** `ARCADE_SECRET` (recommended) and register the URL with BotFather `/newapp`.

📖 Full Persian walkthrough with every button, troubleshooting and BotFather steps: [`../DEPLOY_DASHBOARD_FA.md`](../DEPLOY_DASHBOARD_FA.md).

## Preview mode

Without a D1 binding (`DB`) the Worker still runs: the site and all five games work, runs are signed and verified, but scores are not stored (`source: "preview"`) and the UI falls back to the on-device leaderboard.

## Rebuilding this file

```bash
npm run build:all          # vite build + scripts/build-dashboard-worker.mjs
```

`scripts/build-dashboard-worker.mjs` bundles `worker/index.ts` with esbuild, embeds every file from `dist/` and writes `dashboard/worker.js`. Do not edit `dashboard/worker.js` by hand.
