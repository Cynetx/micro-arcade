# `dashboard/worker.js` — the zero-CLI edition (bot + game in one file)

One self-contained Cloudflare Worker file (≈ 0.65 MB) that contains **everything**:

- the Telegram bot webhook (`/api/telegram/webhook`) and setup helper (`/api/telegram/setup`),
- the full API (`/api/health`, `/api/daily`, `/api/run/start`, `/api/score`, `/api/leaderboard`),
- the whole game frontend, embedded: HTML, hashed JS/CSS, fonts and favicon (fonts are base64, decoded on first request).

Use this to deploy the **Telegram bot + mini game together without a terminal**.

## Deploy the bot + mini game in 7 UI steps

1. **Workers & Pages → Create → Create Worker** → name it `micro-arcade` → **Deploy**.
2. Open **Edit code** → `Explorer` → delete the default `worker.js` → right-click → **Upload** → choose this [`dashboard/worker.js`](https://raw.githubusercontent.com/Cynetx/micro-arcade/main/dashboard/worker.js) → **Deploy**. (The file must be named `worker.js`. You can also open the raw file, copy all the code and paste it into the `worker.js` editor instead of uploading.)
3. **Storage & Databases → D1 SQL Database → Create** → name `micro-arcade-db`. No SQL needed: the Worker creates the `scores` table and indexes itself on first use.
4. Worker → **Settings → Bindings → Add → D1 database** → Variable name **`DB`** → select `micro-arcade-db` → Save/Deploy.

   Reload the Worker URL: the status pill turns green (`WORKER ONLINE · … MS · D1 LIVE`) and scores now land on the global board.

5. Recommended: **Settings → Variables and Secrets → Add → Secret** `ARCADE_SECRET`.
6. In [@BotFather](https://t.me/BotFather) send `/newbot` (or pick an existing bot) and copy its token. Then in the Worker go to **Settings → Variables and Secrets → Add → Secret**: name **`TELEGRAM_BOT_TOKEN`**, value = your bot token → **Save/Deploy**.
7. Open `https://<your-worker-url>/api/telegram/setup` once in your browser (GET is fine; `curl -X POST` works too). The Worker checks the token and sets up everything in one go:
   - registers the webhook at `https://<your-worker-url>/api/telegram/webhook` — the bot runs inside this same Worker (no separate server, no polling);
   - sets the bot's **Play** menu button to your game;
   - registers the `/play` and `/help` commands.

   Success looks like:

   ```json
   {
     "ok": true,
     "bot": "@YourBot",
     "webhook_url": "https://.../api/telegram/webhook",
     "menu_button": { "type": "web_app", "text": "Play", "web_app": { "url": "https://.../" } },
     "commands": ["/play", "/help"]
   }
   ```

   Now open the bot chat, send `/start` or `/play` (or tap **Play**): the bot replies in Persian or English based on your Telegram language and sends a button that opens the game. Prefer doing it by hand? Use BotFather `/newapp` with the same Worker URL.

The token stays in Worker secrets and never reaches the browser. Everything works without it; if you skip the token, the game still runs in a browser but the bot stays silent and `/api/telegram/setup` replies `telegram_not_configured`.

### Admin panel and forced channel join

1. Find your numeric Telegram ID (e.g. via `@userinfobot`) and add a Secret/Variable named `ADMIN_IDS` (comma-separate multiple IDs) under **Settings → Variables and Secrets** → **Save/Deploy**.
2. In the bot's private chat send `/start`; an admin-only “🛠 Admin panel” button appears under the reply. Tap it to open the panel with buttons for enabling/disabling forced join, setting the channel, setting the join link, refreshing and closing.
3. Tap “📢 Set channel” and send `@mychannel` or `-1001234567890` (optionally followed by a link). Tap “🔗 Set join link” and send `https://t.me/+invite` to change the button link; use “✖️ Cancel” to abort. Everything works with buttons — no admin commands to remember.
4. When forced join is on, non-admin users must join the channel before the bot replies and before the mini app opens (the game shows a join gate screen). Admin IDs skip the check. The bot must be an admin of the channel. Settings are stored in the D1 `settings` table; without D1 the panel cannot save changes.
5. Optional env defaults: `FORCE_JOIN_ENABLED`, `FORCE_JOIN_CHANNEL`, `FORCE_JOIN_URL` (panel settings override them). After updating `worker.js`, open `/api/telegram/setup` once to refresh the webhook with inline-button callbacks.

📖 Full Persian walkthrough with every button, troubleshooting and BotFather steps: [`../DEPLOY_DASHBOARD_FA.md`](../DEPLOY_DASHBOARD_FA.md).

## Preview mode

Without a D1 binding (`DB`) the Worker still runs: the site and all five games work, runs are signed and verified, but scores are not stored (`source: "preview"`) and the UI falls back to the on-device leaderboard.

## Rebuilding this file

```bash
npm run build:all          # vite build + scripts/build-dashboard-worker.mjs
```

`scripts/build-dashboard-worker.mjs` bundles `worker/index.ts` with esbuild, embeds every file from `dist/` and writes `dashboard/worker.js`. Do not edit `dashboard/worker.js` by hand.

The zero-build prompt generator lives at [`../public/prompt-generator/index.html`](../public/prompt-generator/index.html) and is copied into `dist/` by Vite, so it is served at `/prompt-generator/` by the Worker as well.
