<div align="center">

# 🎮 MICRO ARCADE

**5 tiny games. 0 servers. 1 Worker.**

A Telegram Mini App (and plain web app) with five original one-thumb games — fully static on a single Cloudflare Worker, with live leaderboards on D1.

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

**Micro Arcade** is a Telegram Mini App that also runs in any modern browser: five small, original games powered by one Worker and zero servers. No VPS, no containers, no bot token in the frontend.

- 🎯 **Five games, five genres** — timing, physics, rhythm, reflex and precision; all playable with one thumb.
- ⚡ **100% static + one Worker** — a ~0.7 MB build with no image or audio downloads; everything is drawn with Canvas/SVG and synthesized with WebAudio.
- 🏆 **Real leaderboards** — the Worker signs every run token, stores scores in D1 and returns daily and all-time boards.
- 🌍 **Bilingual** — full English and Persian UI with RTL layout and localized digits and dates.
- 🕹️ **Works outside Telegram too** — in any browser, on mobile, or on a static host with no backend at all.

## 🕹️ The five games

| # | Game | Genre | Controls | One-liner |
|---|---|---|---|---|
| 01 | **Kabob Rush** | Timing | Tap · `1 2 3` · `Space` | Flip skewers in the green zone; both sides perfect = Chef's Kiss bonus |
| 02 | **Tiny Tornado** | Physics / growth | Drag · `WASD` / arrows | Start as a leaf, swallow the fairground and eat the Ferris wheel before time runs out |
| 03 | **Pocket Sumo** | Rhythm / reflex | Tap · `Space` / `Enter` | Tap on the beat for a DOKKOI shove and push your rival out of the ring |
| 04 | **Echo Bat** | Reflex / memory | Hold · `Space` / tap | The cave is dark; every echo reveals walls and fireflies for a moment |
| 05 | **Woolly Barber** | Precision / relaxing | Drag the clipper · `Space` / `Enter` | Clip the wool outside the dotted line and hit DONE early for a speed bonus |

<p align="center">
  <img src="docs/screenshots/game-kabob.png" width="24%" alt="Kabob Rush gameplay" />
  <img src="docs/screenshots/game-tornado.png" width="24%" alt="Tiny Tornado gameplay" />
  <img src="docs/screenshots/game-sumo.png" width="24%" alt="Pocket Sumo gameplay" />
  <img src="docs/screenshots/game-woolly-trim.png" width="24%" alt="Woolly Barber gameplay" />
</p>

Every day is a shared challenge: all five games derive their seed from the UTC date, so everyone plays the same fairground, cave, rhythm and sheep orders.

## 🚀 Quick start

### 🌐 Option 1: zero commands (upload in the dashboard)

The fastest path — no terminal needed. The prebuilt [`dashboard/worker.js`](dashboard/worker.js) bundles the Worker and the whole site into one file.

1. In the Cloudflare dashboard go to **Workers & Pages → Create → Create Worker**, name it `micro-arcade` and **Deploy**.
2. Open **Edit code** → in `Explorer` delete the default `worker.js` → right-click → **Upload** → pick `dashboard/worker.js` → **Deploy**.
3. Go to **Storage & Databases → D1 SQL Database** and create a database named `micro-arcade-db`. Tables are created automatically on first use.
4. In the Worker go to **Settings → Bindings → Add → D1 database**: variable name **`DB`**, database `micro-arcade-db` → **Save/Deploy**.
5. (Recommended) Add a secret named `ARCADE_SECRET` under **Settings → Variables and Secrets**.

The site works right away; once D1 is bound, the top pill turns green: `WORKER ONLINE · D1 LIVE`.

Full Persian walkthrough with every button name, BotFather setup and troubleshooting: **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)**

### 💻 Option 2: run it locally

Requirements: **Node.js 20+** and `npm`.

```bash
npm install
npm run build
npm run preview        # http://localhost:4173 — playable without a backend
```

To also run the Worker and local D1:

```bash
npm run db:migrate:local
npm run worker:dev     # http://localhost:8787
```

### ⚡ Option 3: deploy with Wrangler

```bash
npx wrangler login
npx wrangler d1 create micro-arcade-db   # paste database_id into wrangler.jsonc
npm run build
npm run db:migrate:remote
npx wrangler secret put ARCADE_SECRET     # recommended
npm run worker:deploy
```

### ✈️ Add it to Telegram

In [@BotFather](https://t.me/BotFather) use `/newapp` and point it at your Worker URL (or custom domain). No bot token is needed.

## 🧠 How it works

1. **Static frontend:** games run in Canvas 2D, sounds are synthesized with WebAudio, and `dist/` is served from Cloudflare's edge.
2. **One tiny Worker:** the `/api/*` routes mint HMAC-signed run tokens, validate scores, store them in D1 and return daily/all-time leaderboards.
3. **Always playable:** if the Worker is unreachable, the daily seed and leaderboard fall back to the browser.

## 📚 Learn more

- 📖 [Step-by-step dashboard deploy guide (Persian)](DEPLOY_DASHBOARD_FA.md)
- 🎬 [Video, thumbnail and shot-list kit](VIDEO_KIT.md)
- 🗂️ [Persian README](README.md)
- 🧩 [dashboard/worker.js](dashboard/worker.js) — single-file upload edition

## 📄 License

Code is **MIT** licensed — see [LICENSE](LICENSE). Bricolage Grotesque, Space Grotesk, DM Mono and Vazirmatn fonts are bundled under the SIL Open Font License.

<div align="center">

**Made with ❤️ for Telegram and the web**

</div>
