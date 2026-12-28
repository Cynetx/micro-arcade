<div align="center">

# 🎮 MICRO ARCADE

**5 tiny games. 0 servers. 1 Worker.**

A Telegram Mini App that also runs like a normal website. Five original games packed into one Cloudflare Worker — no VPS, no Docker, no bot token sitting in your frontend — with live leaderboards stored in D1.

[![Telegram Mini App](https://img.shields.io/badge/Telegram-Mini%20App-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://core.telegram.org/bots/webapps)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Cloudflare D1](https://img.shields.io/badge/Cloudflare-D1-F38020?style=for-the-badge&logo=sqlite&logoColor=white)](https://developers.cloudflare.com/d1/)
[![MIT License](https://img.shields.io/badge/License-MIT-2E7D32?style=for-the-badge)](LICENSE)
[![Bilingual UI](https://img.shields.io/badge/UI-English%20%7C%20%D9%81%D8%A7%D8%B1%D8%B3%DB%8C-F2B33D?style=for-the-badge)](#)

**[🇮🇷 فارسی](README.md) · 🇬🇧 English**

</div>

<div align="center">
  <img src="docs/screenshots/hub-hero.png" alt="MICRO ARCADE hub — 5 tiny games. 0 servers. 1 Worker." width="100%" />
</div>

## ✨ What's Micro Arcade?

**Micro Arcade** is a Telegram Mini App that runs just as happily in any modern browser. It's five games with completely different vibes, powered by one Worker and zero servers — no VPS, no containers, no bot token exposed in the frontend.

- 🎮 **Five games, five moods** — timing, physics, rhythm, reflex and precision; all playable with one thumb.
- ⚡ **Feather-light** — the whole site is about 0.7 MB. Nothing to download except code: every frame is drawn with Canvas/SVG and every sound is synthesized live with WebAudio.
- 🏆 **Leaderboards that actually work** — the Worker signs each run, stores scores in D1, and serves daily and all-time boards.
- 🌍 **Bilingual** — full English and Persian UI, with RTL layout plus localized digits and dates.
- 🕹️ **Works outside Telegram too** — in any browser, on your phone, or on a plain static host with no backend at all.
- 🤖 **Bot + mini app on the same Worker** — give the Worker your bot token and it registers the webhook, answers `/start` and `/play`, and wires the Play button to the game.

## 🕹️ The five games

| # | Game | Genre | Controls | What you actually do |
|---|---|---|---|---|
| 01 | **Kabob Rush** | Timing | Tap · `1 2 3` · `Space` | Flip each skewer right as it hits the green zone. Nail both sides for the Chef's Kiss bonus |
| 02 | **Tiny Tornado** | Physics / growth | Drag · `WASD` / arrows | Start as a leaf, swallow the whole fairground and eat the Ferris wheel before time runs out |
| 03 | **Pocket Sumo** | Rhythm / reflex | Tap · `Space` / `Enter` | Tap on the beat for a DOKKOI shove and push your rival out of the ring |
| 04 | **Echo Bat** | Reflex / memory | Hold · `Space` / tap | The cave is pitch black until you press — each echo lights up walls and fireflies for a moment |
| 05 | **Woolly Barber** | Precision / relaxing | Drag the clipper · `Space` / `Enter` | Trim the wool outside the dotted line and hit DONE early for a speed bonus |

<p align="center">
  <img src="docs/screenshots/game-kabob.png" width="24%" alt="Kabob Rush gameplay" />
  <img src="docs/screenshots/game-tornado.png" width="24%" alt="Tiny Tornado gameplay" />
  <img src="docs/screenshots/game-sumo.png" width="24%" alt="Pocket Sumo gameplay" />
  <img src="docs/screenshots/game-woolly-trim.png" width="24%" alt="Woolly Barber gameplay" />
</p>

Everyone shares the same daily challenge: each game's seed comes from the UTC date, so on any given day we're all seeing the same fairground, cave, rhythm and sheep lineup.

## 🚀 From zero to live

### 🌐 No terminal at all (upload in the dashboard)

This is the easy route: no terminal, no Node install. The prebuilt [`dashboard/worker.js`](dashboard/worker.js) has the Worker and the entire site packed into one file.

1. In the Cloudflare dashboard go to **Workers & Pages → Create → Create Worker**, name it `micro-arcade` and hit **Deploy**.
2. Open **Edit code** → in `Explorer` delete the default `worker.js` → right-click → **Upload** → pick `dashboard/worker.js` → **Deploy**.
3. Go to **Storage & Databases → D1 SQL Database** and create a database called `micro-arcade-db`. The tables build themselves the first time they're needed.
4. In the Worker go to **Settings → Bindings → Add → D1 database**: variable name **`DB`**, database `micro-arcade-db` → **Save/Deploy**.
5. (Good idea) Add a secret called `ARCADE_SECRET` under **Settings → Variables and Secrets**.

The site is live right away; until D1 is hooked up, scores stay in preview mode. Once the database is bound, the pill at the top turns green: `WORKER ONLINE · D1 LIVE`.

Want the full walkthrough with every button name, BotFather setup and fixes for common snags? It's all here (in Persian): **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)**

### 💻 Run it on your machine

You'll need **Node.js 20+** and `npm`.

```bash
npm install
npm run build
npm run preview        # http://localhost:4173 — plays fine without a backend
```

If you also want the Worker and a local D1:

```bash
npm run db:migrate:local
npm run worker:dev     # http://localhost:8787
```

### ⚡ Deploy with Wrangler

```bash
npx wrangler login
npx wrangler d1 create micro-arcade-db   # paste database_id into wrangler.jsonc
npm run build
npm run db:migrate:remote
npx wrangler secret put ARCADE_SECRET     # recommended
npm run worker:deploy
```

### 🤖 Telegram bot + mini app, both on one Worker

1. Create a bot in [@BotFather](https://t.me/BotFather) with `/newbot` and copy its token (it looks like `123456789:AAH...`).
2. Hand the token to your Worker:
   - **Dashboard:** Worker → **Settings → Variables and Secrets → Add → Secret**, name it **`TELEGRAM_BOT_TOKEN`**, paste the token → **Save/Deploy**.
   - **Terminal:** `npx wrangler secret put TELEGRAM_BOT_TOKEN`
3. Open this URL once (GET is enough) so the Worker checks the token and registers the bot webhook, the **Play** menu button, and the `/play` + `/help` commands:
   `https://micro-arcade.<your-subdomain>.workers.dev/api/telegram/setup`
   A successful response looks like this:
   ```json
   {
     "ok": true,
     "bot": "@YourBot",
     "webhook_url": "https://.../api/telegram/webhook",
     "menu_button": { "type": "web_app", "text": "Play", "web_app": { "url": "https://.../" } },
     "commands": ["/play", "/help"]
   }
   ```
4. Open your bot chat, send `/start` or `/play`, or just tap **Play**; the bot replies in your Telegram language (Persian or English) and the game opens.
5. Prefer doing it by hand? Use `/newapp` in BotFather and give it the same Worker URL.

> The bot runs on the same Worker as the game — no always-on process, no polling server, no extra deploy. The token stays in Worker secrets and never reaches the browser. Everything works without it too; `/api/telegram/setup` just replies `telegram_not_configured`.

## 🧠 How it works under the hood

1. **The frontend is just static files:** games run in Canvas 2D, sounds are generated on the fly with WebAudio, and the `dist/` build is served straight from Cloudflare's edge.
2. **One Worker handles the rest:** the `/api/*` routes mint HMAC-signed run tokens, check scores, write them to D1, and return the daily and all-time leaderboards.
3. **It never stops being playable:** if the Worker can't be reached, the daily seed and leaderboard fall back to the browser.
4. **The bot lives here too:** with `TELEGRAM_BOT_TOKEN` set, `/api/telegram/webhook` receives Telegram updates and replies with a Play button.

## 📚 Where to go next

- 📖 [Step-by-step dashboard deploy guide (Persian)](DEPLOY_DASHBOARD_FA.md)
- 🎬 [Video, thumbnail and shot-list kit](VIDEO_KIT.md)
- 🗂️ [Persian README](README.md)
- 🧩 [dashboard/worker.js](dashboard/worker.js) — single-file upload edition

## 📄 License

Code is released under the **MIT** license — see [LICENSE](LICENSE). Bricolage Grotesque, Space Grotesk, DM Mono and Vazirmatn fonts are bundled under the SIL Open Font License.

<div align="center">

**Made with ❤️ for Telegram and the web**

</div>
