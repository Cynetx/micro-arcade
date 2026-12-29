<div align="center">

# 🎮 MICRO ARCADE

**5 tiny games. 0 servers. 1 Worker.**

A mini-game inside a Telegram bot with five games; the bot and the game both run on one Cloudflare Worker — no server, and the bot token never reaches the browser.

[![Telegram Mini App](https://img.shields.io/badge/Telegram-Mini%20App-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://core.telegram.org/bots/webapps)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Cloudflare D1](https://img.shields.io/badge/Cloudflare-D1-F38020?style=for-the-badge&logo=sqlite&logoColor=white)](https://developers.cloudflare.com/d1/)
[![MIT License](https://img.shields.io/badge/License-MIT-2E7D32?style=for-the-badge)](LICENSE)
[![Bilingual UI](https://img.shields.io/badge/UI-English%20%7C%20Persian-F2B33D?style=for-the-badge)](#)

**[🇮🇷 فارسی](README.md) · 🇬🇧 English**

</div>

<div align="center">
  <img src="docs/screenshots/hub-hero.png" alt="MICRO ARCADE hub — 5 tiny games. 0 servers. 1 Worker." width="100%" />
</div>

## ✨ What is Micro Arcade?

Micro Arcade is a **mini-game inside a Telegram bot**: five different games you open right inside the bot. The bot and the game both run on one Cloudflare Worker — no separate server, and the bot token never reaches the browser.

🎮 **Five games, five genres:** timing, physics, rhythm, reflex and precision; all played with one thumb.

🤖 **Bot and game on one Worker:** the bot answers `/start`, `/play` and `/help` in private chats and sends a `Play` button that opens the game.

🏆 **Leaderboards:** scores are stored in `D1` and shown in daily and all-time boards inside Telegram.

⚡ **Small footprint:** the whole game is about 0.7 MB and has no separate image or audio files; graphics are drawn with `Canvas`/`SVG` and sounds are generated live with `WebAudio`.

🌍 **Bilingual:** English and Persian, with right-to-left layout for Persian.

🕹️ **Also opens in a browser:** paste the game link outside Telegram and all five games still work without the bot.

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

Every day, everyone plays the same version of each game, so your score competes fairly with everyone else's that day.

---

## 🎨 Game Prompt Studio

Want to build your own game? The [prompt generator](public/prompt-generator/index.html) asks about your idea, genre, theme, controls, must-haves and must-not-haves, then writes a complete, professional prompt. Hand that prompt to any AI and it will build your game as **one single `worker.js`** for Cloudflare Workers — no extra files, no `npm`, no build step.

Once the Worker is deployed, the same page is live at `https://<your-worker-url>/prompt-generator/`.

---

## 🚀 Full setup: from zero to a Telegram bot

You can do everything with just a mouse in the Cloudflare dashboard — no terminal and no Node install.

**The file you need:** download just this one file: [`dashboard/worker.js`](https://github.com/Cynetx/micro-arcade/blob/main/dashboard/worker.js) — [⬇️ direct download](https://raw.githubusercontent.com/Cynetx/micro-arcade/main/dashboard/worker.js). It contains both the bot and the entire game. Don't upload the zip files or `worker/index.ts` to the dashboard; `worker/index.ts` is only the source for Wrangler, and the ready-to-deploy Cloudflare Worker code is `dashboard/worker.js`.

**Step 1 — Create the Worker:** in the Cloudflare dashboard go to `Workers & Pages → Create → Create Worker`, name it `micro-arcade` and click `Deploy`.

**Step 2 — Put the file into Cloudflare:** open `Edit code` and delete the default `worker.js` in `Explorer`. Then pick one of these two ways:

**Upload the file:** click `Upload`, choose the `dashboard/worker.js` you downloaded and make sure its name is `worker.js`.

**Paste the code:** open the [direct download link](https://raw.githubusercontent.com/Cynetx/micro-arcade/main/dashboard/worker.js), select all the code, copy it and paste it into Cloudflare's `worker.js` editor.

Either way, click `Deploy` when you're done.

**Step 3 — Create the D1 database:** go to `Storage & Databases → D1 SQL Database` and create a database named `micro-arcade-db`. Tables are created automatically on first use.

**Step 4 — Bind D1 to the Worker:** in the Worker go to `Settings → Bindings → Add → D1 database`; set the variable name to `DB`, pick `micro-arcade-db` and click `Save/Deploy`.

**Step 5 — Signing secret:** under `Settings → Variables and Secrets` create a Secret named `ARCADE_SECRET` (recommended). The status pill then turns green and shows `D1 LIVE`.

**Step 6 — Create the Telegram bot:** in [@BotFather](https://t.me/BotFather) send `/newbot` and copy the bot token (looks like `123456789:AAH...`).

**Step 7 — Give the token to the Worker:** in the Worker go to `Settings → Variables and Secrets → Add → Secret`; name it `TELEGRAM_BOT_TOKEN`, paste the token and click `Save/Deploy`.

**Step 8 — Activate the bot:** open this URL once:

```text
https://<your-worker>.workers.dev/api/telegram/setup
```

The Worker checks the token and connects the bot to the game: it sets up the message webhook at `/api/telegram/webhook`, adds the `Play` button and registers the `/play` and `/help` commands.

**Step 9 — Start playing in Telegram:** in the bot chat send `/start` or `/play`, or tap `Play`; the bot replies in your Telegram language and the game opens.

Prefer to register the mini app by hand? Send `/newapp` to BotFather and give it the Worker URL.

> The bot token stays in Worker secrets and never reaches the browser. Without a token, the game works in a browser but the bot stays silent. If you switch bots later, set the new token and open the setup URL again.

### 🛠 Admin panel and forced channel join

**1) Add admin IDs:** find your numeric Telegram ID (for example from `@userinfobot`). In the Worker go to `Settings → Variables and Secrets`, create a Secret or Variable named `ADMIN_IDS` and put your numeric ID there. For multiple admins, separate IDs with commas: `111111111,222222222`. Like the bot token, this value stays on the Worker.

**2) Open the admin panel:** send `/start` to the bot in a private chat; an admin-only button labeled “🛠 Admin panel” appears under the bot's reply. Tap it to open the panel.

The panel shows the forced-join status, channel, join link and D1 connection, with buttons for enabling/disabling forced join, “📢 Set channel”, “🔗 Set join link”, “🔄 Refresh” and “✖️ Close”.

**3) Set the channel and link (buttons only):** tap “📢 Set channel”, then send the channel username or numeric ID — for example `@mychannel` or `-1001234567890`. Public channels get an automatic join link. For a private channel, tap “🔗 Set join link” and send the invite link, e.g. `https://t.me/+invite`. Toggle forced join with the enable/disable button in the panel. There is also a “✖️ Cancel” button while entering a value.

**How forced join works:** when enabled, anyone who is not a member of the channel gets a “join the channel first” message with an “I joined” button instead of the normal bot reply. If they open the game from inside Telegram, a “Join our channel to play” screen blocks play until they join. Admin IDs skip this check. The bot must be an admin of the channel to verify membership. Panel settings are stored in the `settings` table of the `D1` database; without D1, changes cannot be saved.

**Optional defaults:** you can also set `FORCE_JOIN_ENABLED`, `FORCE_JOIN_CHANNEL` and `FORCE_JOIN_URL` as Variables/Secrets; admin panel settings override these defaults.

> After updating the Worker, open `/api/telegram/setup` once so the webhook is re-registered with inline-button callbacks (`callback_query`). From this version on, sending `/start` or any admin message also refreshes the webhook automatically.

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

**The game in the browser:** graphics are drawn on `Canvas 2D` and sounds are generated with `WebAudio`; the game files load from Cloudflare's servers.

**Score storage:** the Worker checks every score, stores it in `D1`, and returns the daily and all-time leaderboards.

**Telegram bot:** once the bot token is set, Telegram messages arrive at the same Worker and the bot answers with a Play button; no separate server or always-on process.

**If the Worker is down:** the games keep working with a local version and scores stay in the browser for now.

---

## 📚 Learn more

- [Step-by-step dashboard deploy guide (Persian)](DEPLOY_DASHBOARD_FA.md)

- [Video, thumbnail and shot-list kit](VIDEO_KIT.md)

- [Persian README](README.md)

- [dashboard/worker.js](dashboard/worker.js) — single-file upload edition

- [Game Prompt Studio](public/prompt-generator/index.html) — also live at `https://<your-worker-url>/prompt-generator/` after deploy

---

## 📄 License

Code is released under the **MIT** license — see [LICENSE](LICENSE). Bricolage Grotesque, Space Grotesk, DM Mono and Vazirmatn fonts are bundled under the SIL Open Font License.

<div align="center">

**Made with ❤️ for Telegram and the web**

</div>
