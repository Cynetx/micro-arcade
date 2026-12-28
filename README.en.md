<div align="center">

# 🎮 MICRO ARCADE

**5 tiny games. 0 servers. 1 Worker.**

A mini-game inside Telegram bots (a Telegram Mini App) with five games; the bot and the game both run on one Cloudflare Worker — no VPS, no server, and no bot token in the frontend.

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

Micro Arcade is a **mini-game inside a Telegram bot**: five different games that open inside the bot, and the bot itself runs on the same Cloudflare Worker. No VPS, no Docker and no bot token in the frontend — the token stays in Worker secrets.

🎮 **Five games, five genres:** timing, physics, rhythm, reflex and precision; all played with one thumb.

🤖 **Bot and game on one Worker:** the bot answers `/start`, `/play` and `/help` in private chats and sends a `Play` button that opens the game.

🏆 **Leaderboards:** the Worker signs every run, stores scores in `D1` and serves daily and all-time boards.

⚡ **Small footprint:** the whole game is about 0.7 MB; graphics use `Canvas` and `SVG`, sounds use `WebAudio`.

🌍 **Bilingual:** English and Persian, with right-to-left layout for Persian.

🕹️ **Also opens in a browser:** paste the Worker URL outside Telegram and the games still work without a backend.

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

## 🚀 Full setup: from zero to a Telegram bot

You can do everything with just a mouse in the Cloudflare dashboard — no terminal and no Node install. The prebuilt [`dashboard/worker.js`](dashboard/worker.js) contains both the bot and the entire game.

**Step 1 — Create the Worker:** in the Cloudflare dashboard go to `Workers & Pages → Create → Create Worker`, name it `micro-arcade` and click `Deploy`.

**Step 2 — Upload the game:** open `Edit code`; in `Explorer` delete the default `worker.js`, click `Upload`, pick `dashboard/worker.js` and click `Deploy`.

**Step 3 — Create the D1 database:** go to `Storage & Databases → D1 SQL Database` and create a database named `micro-arcade-db`. Tables are created automatically on first use.

**Step 4 — Bind D1 to the Worker:** in the Worker go to `Settings → Bindings → Add → D1 database`; set the variable name to `DB`, pick `micro-arcade-db` and click `Save/Deploy`.

**Step 5 — Signing secret:** under `Settings → Variables and Secrets` create a Secret named `ARCADE_SECRET` (recommended). The status pill then turns green and shows `D1 LIVE`.

**Step 6 — Create the Telegram bot:** in [@BotFather](https://t.me/BotFather) send `/newbot` and copy the bot token (looks like `123456789:AAH...`).

**Step 7 — Give the token to the Worker:** in the Worker go to `Settings → Variables and Secrets → Add → Secret`; name it `TELEGRAM_BOT_TOKEN`, paste the token and click `Save/Deploy`.

**Step 8 — Activate the bot:** open this URL once:

```text
https://<your-worker>.workers.dev/api/telegram/setup
```

The Worker checks the token with Telegram, registers the webhook at `/api/telegram/webhook`, sets the `Play` menu button and registers the `/play` and `/help` commands.

**Step 9 — Start playing in Telegram:** in the bot chat send `/start` or `/play`, or tap `Play`; the bot replies in your Telegram language and the game opens.

Prefer to register the mini app by hand? Send `/newapp` to BotFather and give it the Worker URL.

> The bot token stays in Worker secrets and never reaches the browser. Without a bot token, the game still works in a browser but the bot stays silent; `/api/telegram/setup` replies `telegram_not_configured`. If you switch bots later, set the new token and open the setup URL again.

Full guide with details, troubleshooting and every Cloudflare button: **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)** (Persian).

### 💻 Run and deploy from a terminal (for development)

To run it locally you need `Node.js 20+` and `npm`:

```bash
npm install
npm run build
npm run preview
```

The preview runs at `http://localhost:4173`. To run the Worker and local `D1` too:

```bash
npm run db:migrate:local
npm run worker:dev
```

To deploy with Wrangler:

```bash
npx wrangler login
npx wrangler d1 create micro-arcade-db
npm run build
npm run db:migrate:remote
npx wrangler secret put ARCADE_SECRET
npx wrangler secret put TELEGRAM_BOT_TOKEN
npm run worker:deploy
```

Paste the `database_id` printed by `d1 create` into `wrangler.jsonc`. After deploying, open `/api/telegram/setup` on your Worker domain once to activate the bot. Setting `ARCADE_SECRET` is recommended.

---

## 🧠 How it works

**Static frontend:** games run on `Canvas 2D`, sounds are generated with `WebAudio`, and the `dist/` build is served from Cloudflare's edge.

**One Worker:** `/api/*` routes mint HMAC-signed tokens, validate scores, store them in `D1` and return the leaderboards.

**Telegram bot:** with `TELEGRAM_BOT_TOKEN` set, `/api/telegram/webhook` receives Telegram updates and the bot answers with a Play button; no separate server and no polling.

**No backend needed:** if the Worker is unreachable, the game falls back to local seeds and keeps scores in the browser.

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
