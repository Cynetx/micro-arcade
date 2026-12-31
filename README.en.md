<div align="center">

<img src="docs/readme-banner.svg" alt="MICRO ARCADE — 5 tiny games. 0 servers. 1 Worker." width="100%" />

<br />

<h3>Five one-thumb arcades that live inside Telegram — no VPS, no backend to babysit, no cold starts.</h3>

<p>
  Both the Telegram bot and all five games run on <b>one Cloudflare Worker</b>.<br />
  Zero external image or audio files, and your bot token never touches the browser.
</p>

<p>
  <a href="https://core.telegram.org/bots/webapps"><img src="https://img.shields.io/badge/Telegram-Mini%20App-26A5E4?style=for-the-badge&logo=telegram&logoColor=white" alt="Telegram Mini App" /></a>
  <a href="https://workers.cloudflare.com/"><img src="https://img.shields.io/badge/Cloudflare-1%20Worker-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare Workers" /></a>
  <a href="https://developers.cloudflare.com/d1/"><img src="https://img.shields.io/badge/Cloudflare-D1%20SQLite-171512?style=for-the-badge&logo=sqlite&logoColor=F4C95D" alt="Cloudflare D1" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-2F7D62?style=for-the-badge" alt="MIT License" /></a>
  <a href="README.md"><img src="https://img.shields.io/badge/UI-EN%20%7C%20FA-E95736?style=for-the-badge" alt="Bilingual UI" /></a>
</p>

<p>
  <a href="README.md">🇮🇷 فارسی</a> · <b>🇬🇧 English</b>
</p>

<p>
  <a href="#games">🕹️ Games</a> ·
  <a href="#deploy">🚀 3-Min Deploy</a> ·
  <a href="#admin">🛠 Admin Panel</a> ·
  <a href="#prompt-studio">🎨 Prompt Studio</a> ·
  <a href="#architecture">🧠 Architecture</a>
</p>

<br />

<img src="docs/screenshots/hub-hero.png" alt="MICRO ARCADE hub — 5 tiny games. 0 servers. 1 Worker." width="100%" />

</div>

<br />

## ✨ Why Micro Arcade?

<table>
  <tr>
    <td width="50%" valign="top">
      <b>🎮 Five games, five distinct genres</b><br />
      Timing, physics, rhythm, reflex and precision — all designed for one-thumb play on the train, in line for coffee, or during meetings that could have been an email.
    </td>
    <td width="50%" valign="top">
      <b>🤖 Bot + Mini App in one Worker</b><br />
      One Cloudflare Worker serves the games and runs the Telegram bot webhook (<code>/start</code>, <code>/play</code>, <code>/help</code>) with a native <code>Play</code> button.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>🏆 Signed runs & D1 leaderboards</b><br />
      Every run gets a one-time <code>HMAC-SHA256</code> token. Scores are verified on the edge and stored in <code>Cloudflare D1</code> for daily and all-time boards.
    </td>
    <td width="50%" valign="top">
      <b>⚡ Tiny ~0.7 MB footprint</b><br />
      Zero image or audio assets! Visuals are drawn live with <code>Canvas 2D</code> & <code>SVG</code>, and 6 original soundtracks + SFX are synthesized in real time via <code>WebAudio</code>.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>🛠 Button-only admin panel</b><br />
      Toggle forced channel membership right from the bot with inline buttons — enforced in both the bot chat and the Mini App itself.
    </td>
    <td width="50%" valign="top">
      <b>🌍 Bilingual & browser-ready</b><br />
      Full English (LTR) and Persian (RTL) UI. Open the URL outside Telegram and all five games still play cleanly with local leaderboards.
    </td>
  </tr>
</table>

---

<a id="games"></a>

## 🕹️ Five games, five vibes

> [!NOTE]
> **Fair daily challenges:** At midnight `UTC`, deterministic daily seeds roll over for all five games — so everyone plays the exact same grill, town, cave, and sheep today.

| # | Game | Genre | Controls | The pitch |
| :-: | :--- | :---: | :---: | :--- |
| **01** | **Kabob Rush** | Timing | Tap · `1 2 3` · `Space` | Three skewers, one roaring grill. Flip inside the green zone; both sides perfect = **Chef's Kiss** bonus. |
| **02** | **Tiny Tornado** | Physics / growth | Drag · `WASD` / arrows | A polite little storm with a giant appetite. Start with a leaf, swallow the town, and eat the **Ferris wheel** in 50 seconds. |
| **03** | **Pocket Sumo** | Rhythm / reflex | Tap · `Space` / `Enter` | A golden ring closes on the beat. Tap right on time for a **DOKKOI** shove and send five rikishi out of the ring. |
| **04** | **Echo Bat** | Reflex / memory | Hold · `Space` / tap | The cave is pitch dark — scream! Every flap emits a sonar ripple that briefly paints walls and fireflies in warm light. |
| **05** | **Woolly Barber** | Precision / chill | Drag · `Space` / `Enter` | He came in for a trim; leave him a masterpiece. Shave outside the dotted line and hit `DONE` early for a speed bonus. |

<div align="center">
  <img src="docs/screenshots/game-kabob.png" width="19%" alt="Kabob Rush gameplay" />
  <img src="docs/screenshots/game-tornado.png" width="19%" alt="Tiny Tornado gameplay" />
  <img src="docs/screenshots/game-sumo.png" width="19%" alt="Pocket Sumo gameplay" />
  <img src="docs/screenshots/game-echo.png" width="19%" alt="Echo Bat gameplay" />
  <img src="docs/screenshots/game-woolly-trim.png" width="19%" alt="Woolly Barber gameplay" />
</div>

<details>
  <summary><b>📱 Peek at mobile screens & online leaderboard</b></summary>
  <br />
  <div align="center">
    <img src="docs/screenshots/mobile-sumo.png" width="23%" alt="Pocket Sumo on mobile" />
    <img src="docs/screenshots/mobile-echo.png" width="23%" alt="Echo Bat on mobile" />
    <img src="docs/screenshots/mobile-woolly.png" width="23%" alt="Woolly Barber on mobile" />
    <img src="docs/screenshots/mobile-result.png" width="23%" alt="Online leaderboard on mobile" />
  </div>
</details>

---

<a id="prompt-studio"></a>

## 🎨 Dream Prompt Studio

> [!TIP]
> **Want to invent your own Telegram game?**
> Open the built-in [Game Prompt Studio](public/prompt-generator/index.html) — pick your idea, genre, aesthetic, controls, and rules, and get a polished, production-grade prompt. Hand it to any AI and it will generate **one self-contained `worker.js`** ready for Cloudflare Workers — no `npm`, no build step, no extra files.
>
> Once deployed, the studio is also live at `https://<your-worker-url>/prompt-generator/`.

---

<a id="deploy"></a>

## 🚀 Zero-CLI setup (3 minutes, mouse only)

No terminal, no Node install, no server. Everything — the bot and all five games — is packed into **one ready-to-upload file**:

<div align="center">

[![Direct Download dashboard/worker.js](https://img.shields.io/badge/%E2%AC%87%EF%B8%8F_DIRECT_DOWNLOAD-dashboard%2Fworker.js-F38020?style=for-the-badge)](https://raw.githubusercontent.com/Cynetx/micro-arcade/main/dashboard/worker.js)
[![View on GitHub](https://img.shields.io/badge/%F0%9F%93%84_VIEW_FILE-GitHub-171512?style=for-the-badge)](https://github.com/Cynetx/micro-arcade/blob/main/dashboard/worker.js)

</div>

> [!IMPORTANT]
> Only upload [`dashboard/worker.js`](https://github.com/Cynetx/micro-arcade/blob/main/dashboard/worker.js) to the Cloudflare dashboard. Do not upload repository zip files or `worker/index.ts` (that file is only the TypeScript source for Wrangler).

### Phase 1 — Put the arcade on Cloudflare

- **Step 1 · Create the Worker:** In Cloudflare Dashboard go to `Workers & Pages → Create → Create Worker`, name it `micro-arcade`, and click `Deploy`.
- **Step 2 · Replace `worker.js`:** Open `Edit code`, delete the default `worker.js` in `Explorer`, and either:
  - **Upload:** Click `Upload`, select the downloaded `dashboard/worker.js` (make sure it's named `worker.js`), and hit `Deploy`.
  - **Paste:** Open the [direct download link](https://raw.githubusercontent.com/Cynetx/micro-arcade/main/dashboard/worker.js), copy all, paste into `worker.js`, and hit `Deploy`.

### Phase 2 — Turn on D1 leaderboards & signing

- **Step 3 · Create D1:** Go to `Storage & Databases → D1 SQL Database` and create `micro-arcade-db` (tables are created automatically on first use).
- **Step 4 · Bind D1:** In your Worker go to `Settings → Bindings → Add → D1 database`, set variable name to `DB`, select `micro-arcade-db`, and click `Save/Deploy`.
- **Step 5 · Signing secret:** In `Settings → Variables and Secrets`, add a Secret named `ARCADE_SECRET` (recommended). The status pill in the arcade now turns green (`D1 live`).

### Phase 3 — Connect your Telegram bot

- **Step 6 · Create the bot:** Send `/newbot` to [@BotFather](https://t.me/BotFather) and copy the token (`123456789:AAH...`).
- **Step 7 · Add the secret:** In `Settings → Variables and Secrets → Add → Secret`, create `TELEGRAM_BOT_TOKEN`, paste the token, and click `Save/Deploy`.
- **Step 8 · Activate once:** Open this URL in your browser:

```text
https://<your-worker>.workers.dev/api/telegram/setup
```

The Worker verifies the token, registers `/api/telegram/webhook`, adds the `Play` menu button, and sets `/play` & `/help` commands.

- **Step 9 · Play!** Send `/start` or `/play` to your bot (or tap `Play`). Prefer manual registration? Send `/newapp` to BotFather with your Worker URL.

> [!NOTE]
> `TELEGRAM_BOT_TOKEN` stays strictly inside Worker secrets and never reaches the browser. Without it, all five games still work in any browser. If you switch bots later, update the secret and open `/api/telegram/setup` again.

📖 Full visual walkthrough & troubleshooting (Persian): **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)**

---

<a id="admin"></a>

## 🛠 Admin panel & forced channel join

1. **Add admin IDs:** Grab your numeric Telegram ID (e.g. via `@userinfobot`) and add `ADMIN_IDS` in `Settings → Variables and Secrets` (comma-separated for multiple admins: `111111111,222222222`).
2. **Open the panel:** Send `/start` to the bot in a private chat — an admin-only **“🛠 Admin panel”** button appears under the reply.
3. **Button-only controls:** Toggle forced join, set a public channel (`@mychannel`) or numeric ID (`-1001234567890`), set a private invite link (`https://t.me/+invite`), refresh, or close — no slash commands to memorize.
4. **How it works:** Non-members see a join gate in both the bot chat and inside the Mini App (verified via Telegram `initData` HMAC + `getChatMember`). Admins bypass the gate. The bot must be an admin of the channel, and `D1` must be bound so settings persist in the `settings` table.

> [!TIP]
> After updating the Worker, open `/api/telegram/setup` once so `callback_query` updates are registered. From this version on, `/start` and admin messages also auto-refresh the webhook.

### Worker bindings & secrets reference

| Name | Kind | Required? | Purpose |
| :--- | :---: | :---: | :--- |
| `DB` | D1 Binding | Recommended | `micro-arcade-db` for leaderboards & admin panel `settings` |
| `ARCADE_SECRET` | Secret | Recommended | `HMAC-SHA256` key for one-time run tokens |
| `TELEGRAM_BOT_TOKEN` | Secret | For bot | Bot token from `@BotFather` (never sent to the browser) |
| `ADMIN_IDS` | Secret / Var | Optional | Comma-separated numeric Telegram user IDs |
| `FORCE_JOIN_ENABLED` / `CHANNEL` / `URL` | Var | Optional | Default forced-join values (overridden by the admin panel) |

---

<a id="architecture"></a>

## 🧠 Under the hood

```mermaid
flowchart LR
    U["📱 Telegram / 🌐 Browser"] -->|"Static UI + /api/*"| W["⚡ 1 Cloudflare Worker"]
    W -->|"Canvas 2D + WebAudio"| A["📦 Edge Assets (~0.7 MB)"]
    W -->|"HMAC-SHA256 + Bot Webhook"| T["🤖 Telegram Bot API"]
    W -->|"Daily & All-Time + Settings"| D[("🗄️ Cloudflare D1")]
```

Everything runs from Cloudflare's edge with zero always-on servers. If the Worker is unreachable, the arcade degrades gracefully to local seeds and `localStorage` leaderboards.

<details>
  <summary><b>💻 Local development, tests & Wrangler CLI deploy</b></summary>
  <br />

Requires `Node.js 20+` and `npm`.

```bash
# Local preview (http://localhost:4173)
npm install
npm run build
npm run preview

# Local Worker + D1
npm run db:migrate:local
npm run worker:dev

# Typecheck, Playwright E2E smoke tests, and Worker API integration tests
npm run typecheck
npm test
npm run test:worker

# Build both dist/ and the single-file dashboard/worker.js
npm run build:all
```

```bash
# Deploy via Wrangler
npx wrangler login
npx wrangler d1 create micro-arcade-db   # paste database_id into wrangler.jsonc
npm run build
npm run db:migrate:remote
npx wrangler secret put ARCADE_SECRET
npx wrangler secret put TELEGRAM_BOT_TOKEN
npm run worker:deploy
```

After deploying, visit `/api/telegram/setup` once on your Worker domain to activate the bot.

</details>

---

## 📚 More resources

<table>
  <tr>
    <td align="center" width="20%"><a href="DEPLOY_DASHBOARD_FA.md"><b>📖 Deploy Guide</b><br /><sub>No-CLI walkthrough (FA)</sub></a></td>
    <td align="center" width="20%"><a href="VIDEO_KIT.md"><b>🎬 Video Kit</b><br /><sub>Scripts & thumbnails</sub></a></td>
    <td align="center" width="20%"><a href="dashboard/worker.js"><b>🧩 Dashboard Worker</b><br /><sub>Single-file upload</sub></a></td>
    <td align="center" width="20%"><a href="public/prompt-generator/index.html"><b>🎨 Prompt Studio</b><br /><sub>Generate your own game</sub></a></td>
    <td align="center" width="20%"><a href="README.md"><b>🇮🇷 فارسی</b><br /><sub>Persian README</sub></a></td>
  </tr>
</table>

---

## 📄 License

Code is released under the **MIT** license — see [LICENSE](LICENSE). `Bricolage Grotesque`, `Space Grotesk`, `DM Mono` and `Vazirmatn` fonts are bundled under the `SIL OFL`.

<br />

<div align="center">

**No coins needed — drop a ⭐ and go flip some kabobs!**

<sub>Made with ❤️ for Telegram and the web · MICRO ARCADE</sub>

</div>
