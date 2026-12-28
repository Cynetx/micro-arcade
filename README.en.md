<div align="center">

# 🎮 MICRO ARCADE

**5 tiny games. 0 servers. 1 Worker.**

A Telegram Mini App with five games, no servers — one Cloudflare Worker and leaderboards on D1. Works inside Telegram and in any modern browser.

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

## ✨ What is Micro Arcade?

A Telegram Mini App with five different games, running on one Cloudflare Worker — no VPS, no Docker, and no bot token in the frontend. The bot token stays in Worker secrets.

- 🎮 **Five games, five genres:** timing, physics, rhythm, reflex and precision; all played with one thumb.

- ⚡ **Small footprint:** the whole site is about 0.7 MB; graphics are drawn with `Canvas` and `SVG`, and sounds are synthesized with `WebAudio`.

- 🏆 **Leaderboards:** the Worker signs every run, stores scores in `D1` and serves daily and all-time boards.

- 🌍 **Bilingual:** English and Persian (RTL) interfaces.

- 🕹️ **Works outside Telegram too:** in a browser, on mobile, or on a static host.

- 🤖 **Bot on the same Worker:** with a bot token set, the Worker registers the webhook, answers `/start` and `/play` in private chats, and wires the `Play` button to the game.

---

## 🕹️ The five games

| # | Game | Genre | Controls | What you do |
|---|---|---|---|---|
| 01 | **Kabob Rush** | Timing | Tap · `1 2 3` · `Space` | Flip each skewer right as it hits the green zone; both sides perfect = Chef's Kiss bonus |
| 02 | **Tiny Tornado** | Physics / growth | Drag · `WASD` / arrows | Start as a leaf and swallow the whole fairground, including the Ferris wheel, before time runs out |
| 03 | **Pocket Sumo** | Rhythm / reflex | Tap · `Space` / `Enter` | Tap on the beat for a DOKKOI shove and push your rival out of the ring |
| 04 | **Echo Bat** | Reflex / memory | Hold · `Space` / tap | The cave is dark; every echo briefly reveals walls and fireflies |
| 05 | **Woolly Barber** | Precision / relaxing | Drag the clipper · `Space` / `Enter` | Trim the wool outside the dotted line and hit `DONE` early for a speed bonus |

<p align="center">
  <img src="docs/screenshots/game-kabob.png" width="24%" alt="Kabob Rush gameplay" />
  <img src="docs/screenshots/game-tornado.png" width="24%" alt="Tiny Tornado gameplay" />
  <img src="docs/screenshots/game-sumo.png" width="24%" alt="Pocket Sumo gameplay" />
  <img src="docs/screenshots/game-woolly-trim.png" width="24%" alt="Woolly Barber gameplay" />
</p>

Everyone gets the same daily challenge: each game's seed comes from the UTC date, so on any given day we all play the same fairground, cave, rhythm and sheep lineup.

---

## 🚀 Quick start

### 🌐 Option 1: no terminal (mouse only)

The prebuilt [`dashboard/worker.js`](dashboard/worker.js) contains both the Worker and the entire site.

1. In the Cloudflare dashboard go to `Workers & Pages → Create → Create Worker`, name it `micro-arcade` and click `Deploy`.

2. Open `Edit code`; in `Explorer` delete the default `worker.js`, click `Upload`, pick `dashboard/worker.js` and click `Deploy`.

3. Go to `Storage & Databases → D1 SQL Database` and create a database named `micro-arcade-db`. Tables are created automatically on first use.

4. In the Worker go to `Settings → Bindings → Add → D1 database`; set the variable name to `DB`, pick `micro-arcade-db` and click `Save/Deploy`.

5. Optional: add a Secret named `ARCADE_SECRET` under `Settings → Variables and Secrets`.

Once D1 is connected, the status pill at the top turns green (`D1 LIVE`).

Full guide with details, troubleshooting and BotFather setup: **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)** (Persian).

### 💻 Option 2: run it locally

Requirements: `Node.js 20+` and `npm`.

```bash
npm install
npm run build
npm run preview
```

The preview runs at `http://localhost:4173` and works without a backend. To run the Worker and local `D1` as well:

```bash
npm run db:migrate:local
npm run worker:dev
```

### ⚡ Option 3: deploy with Wrangler

```bash
npx wrangler login
npx wrangler d1 create micro-arcade-db
npm run build
npm run db:migrate:remote
npx wrangler secret put ARCADE_SECRET
npm run worker:deploy
```

Paste the `database_id` from `d1 create` into `wrangler.jsonc`. Setting `ARCADE_SECRET` is recommended.

---

## 🤖 Telegram bot on the same Worker

The bot and the mini app run on one Worker — no separate server and no polling process.

**1. Create a bot:** in [@BotFather](https://t.me/BotFather) send `/newbot` and copy the bot token (looks like `123456789:AAH...`).

**2. Give the token to the Worker:** go to `Settings → Variables and Secrets → Add → Secret`, set the name to `TELEGRAM_BOT_TOKEN`, paste the token and click `Save/Deploy`. Or from the terminal:

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
```

**3. Activate:** open this URL once:

```text
https://<your-worker>.workers.dev/api/telegram/setup
```

The Worker checks the token with Telegram, registers the webhook at `https://<your-worker>.workers.dev/api/telegram/webhook`, sets the `Play` menu button and registers the `/play` and `/help` commands.

**4. Test:** in the bot chat send `/start` or `/play`, or tap `Play`; the bot replies in your Telegram language and the game opens.

Prefer doing it by hand? Use `/newapp` in BotFather and give it the Worker URL.

> The bot token stays in Worker secrets and never reaches the browser. Everything works without it too; in that case `/api/telegram/setup` replies `telegram_not_configured`.

---

## 🧠 How it works

- **Static frontend:** games run on `Canvas 2D`, sounds are generated with `WebAudio`, and the `dist/` build is served from Cloudflare's edge.

- **One Worker:** `/api/*` routes mint HMAC-signed tokens, validate scores, store them in `D1` and return the leaderboards.

- **Bot (optional):** with `TELEGRAM_BOT_TOKEN` set, `/api/telegram/webhook` receives Telegram updates and the bot answers with a Play button.

- **No backend needed:** if the Worker is unreachable, the game falls back to local seeds and keeps scores in the browser.

---

## 📚 Learn more

- [Step-by-step dashboard deploy guide (Persian)](DEPLOY_DASHBOARD_FA.md)

- [Video, thumbnail and shot-list kit](VIDEO_KIT.md)

- [Persian README](README.md)

- [dashboard/worker.js](dashboard/worker.js) — single-file upload edition

---

## 📄 License

Code is released under the **MIT** license — see [LICENSE](LICENSE). Bricolage Grotesque, Space Grotesk, DM Mono and Vazirmatn fonts are bundled under the SIL Open Font License.

<div align="center">

**Made with ❤️ for Telegram and the web**

</div>
