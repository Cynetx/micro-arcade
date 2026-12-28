<div align="center">

# 🎮 MICRO ARCADE

**۵ بازی جمع‌وجور. ۰ سرور. ۱ ورکر.**

یه مینی‌اپ تلگرامیه که بیرون از تلگرام هم مثل یه سایت معمولی اجرا می‌شه؛ پنج بازی بامزه که همه‌شون با یه Cloudflare Worker و بدون هیچ سروری کار می‌کنن و جدول امتیازشون هم روی D1 نگه داشته می‌شه.

[![Telegram Mini App](https://img.shields.io/badge/Telegram-Mini%20App-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://core.telegram.org/bots/webapps)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Cloudflare D1](https://img.shields.io/badge/Cloudflare-D1-F38020?style=for-the-badge&logo=sqlite&logoColor=white)](https://developers.cloudflare.com/d1/)
[![MIT License](https://img.shields.io/badge/License-MIT-2E7D32?style=for-the-badge)](LICENSE)
[![Bilingual UI](https://img.shields.io/badge/UI-%D9%81%D8%A7%D8%B1%D8%B3%DB%8C%20%7C%20English-F2B33D?style=for-the-badge)](#)

**🇮🇷 فارسی · [🇬🇧 English](README.en.md)**

</div>

<div align="center">
  <img src="docs/screenshots/hub-persian.png" alt="صفحهٔ اصلی میکرو آرکید به زبان فارسی" width="100%" />
</div>

<div dir="rtl">

## ✨ میکرو آرکید چیه؟

**میکرو آرکید** یه مینی‌اپ تلگرامیه که تو هر مرورگر مدرنی هم اجرا می‌شه: پنج بازی مختلف، با یه Worker و بدون هیچ سروری. نه VPS، نه داکر، نه توکن رباتی که تو فرانت‌اند لو بره.

- 🎮 **پنج بازی، پنج حال‌وهوا** — تایمینگ، فیزیک، ریتم، رفلکس و دقت؛ همه فقط با یه انگشت.
- ⚡ **سبک و سریع** — کل سایت حدود ۰٫۷ مگابایته؛ هیچ عکس یا فایل صوتی‌ای دانلود نمی‌شه، چون همه‌چیز با Canvas و SVG کشیده می‌شه و صداها با WebAudio ساخته می‌شن.
- 🏆 **جدول امتیاز واقعی** — Worker هر دور بازی رو امضا می‌کنه، امتیاز رو می‌ریزه تو D1 و جدول روزانه و کلی رو تحویل می‌ده.
- 🌍 **دو زبانه** — رابطش هم فارسیه هم انگلیسی؛ فارسیش کاملاً راست‌به‌چپه با اعداد و تاریخ فارسی.
- 🕹️ **بدون تلگرام هم کار می‌کنه** — تو هر مرورگری، روی موبایل، یا حتی روی یه هاست استاتیک بدون بک‌اند.
- 🤖 **ربات و مینی‌اپ با هم روی یه Worker** — توکن رباتت رو بده به Worker تا خودش وب‌هوک رو ثبت کنه، به `/start` و `/play` جواب بده و دکمهٔ Play رو به بازی وصل کنه.

## 🕹️ پنج بازی

| # | بازی | سبک | کنترل | در یک خط |
|---|---|---|---|---|
| ۰۱ | **کباب‌چی** · Kabob Rush | تایمینگ | لمس · `1 2 3` · `Space` | سیخ رو دقیقاً وقتی رسید به ناحیهٔ سبز برگردون؛ اگه هر دو طرف بی‌نقص باشه، پاداش آشپز رو می‌گیری |
| ۰۲ | **گردباد کوچک** · Tiny Tornado | فیزیک و رشد | کشیدن · `WASD` یا کلیدهای جهت | از یه برگ شروع کن و کل شهر بازی رو ببلع؛ چرخ‌فلک رو هم قبل از تموم شدن وقت بخور |
| ۰۳ | **سوموی جیبی** · Pocket Sumo | ریتم و رفلکس | لمس · `Space` / `Enter` | روی ضرب بزن و با «دوکوی» حریف رو از حلقه بنداز بیرون |
| ۰۴ | **خفاش پژواک** · Echo Bat | رفلکس و حافظه | نگه‌داشتن · `Space` یا لمس | غار تاریکه؛ هر بار که صدا می‌دی، دیوارها و کرم‌های شب‌تاب برای یه لحظه پیدا می‌شن |
| ۰۵ | **آرایشگاه پشمی** · Woolly Barber | دقت و آرامش | کشیدن موس · `Space` / `Enter` | پشم‌های بیرون خط رو بچین و زودتر از بقیه DONE رو بزن تا پاداش سرعت بگیری |

<p align="center">
  <img src="docs/screenshots/game-kabob.png" width="24%" alt="کباب‌چی" />
  <img src="docs/screenshots/game-tornado.png" width="24%" alt="گردباد کوچک" />
  <img src="docs/screenshots/game-sumo.png" width="24%" alt="سوموی جیبی" />
  <img src="docs/screenshots/game-woolly-trim.png" width="24%" alt="آرایشگاه پشمی" />
</p>

هر روز یه چالش مشترکه: بذر هر پنج بازی از تاریخ UTC ساخته می‌شه، پس همه تو یه روز دقیقاً همون زمین، غار، ریتم و ترتیب گوسفندها رو می‌بینن.

## 🚀 از صفر تا آنلاین

### 🌐 بدون ترمینال (فقط با موس)

سریع‌ترین و راحت‌ترین راهه؛ نه ترمینال می‌خوای نه Node. فایل آمادهٔ [`dashboard/worker.js`](dashboard/worker.js) هم Worker رو داره هم کل سایت رو.

1. تو داشبورد Cloudflare برو **Workers & Pages → Create → Create Worker**، اسمش رو بذار `micro-arcade` و **Deploy** رو بزن.
2. برو تو **Edit code** → تو `Explorer` فایل پیش‌فرض `worker.js` رو پاک کن → راست‌کلیک → **Upload** → `dashboard/worker.js` رو بده بالا → **Deploy**.
3. از منوی **Storage & Databases → D1 SQL Database** یه دیتابیس با اسم `micro-arcade-db` بساز. جدول‌ها اولین بار خودشون ساخته می‌شن.
4. تو Worker برو **Settings → Bindings → Add → D1 database**؛ اسم متغیر رو بذار **`DB`** و دیتابیس `micro-arcade-db` رو انتخاب کن → **Save/Deploy**.
5. (خوب‌تره) تو **Settings → Variables and Secrets** یه Secret با اسم `ARCADE_SECRET` اضافه کن.

سایت از همون اول بالا میاد؛ فقط تا وقتی D1 وصل نشده، امتیازها حالت پیش‌نمایش دارن. بعد از وصل کردن D1، اون نشانگر بالای صفحه سبز می‌شه: `WORKER ONLINE · D1 LIVE`.

اگه دوست داری قدم‌به‌قدم با اسم همهٔ دکمه‌ها بری جلو، ساختن ربات تو BotFather و رفع مشکل‌های احتمالی، این راهنما رو بخون: **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)**

### 💻 اجرا روی سیستم خودت

چی لازم داری؟ **Node.js 20** به بالا و `npm`.

```bash
npm install
npm run build
npm run preview        # http://localhost:4173 — بدون بک‌اند هم بازی می‌کنه
```

اگه می‌خوای Worker و D1 رو هم لوکال بالا بیاری:

```bash
npm run db:migrate:local
npm run worker:dev     # http://localhost:8787
```

### ⚡ دیپلوی با Wrangler

```bash
npx wrangler login
npx wrangler d1 create micro-arcade-db   # database_id رو بذار تو wrangler.jsonc
npm run build
npm run db:migrate:remote
npx wrangler secret put ARCADE_SECRET     # توصیه می‌شه
npm run worker:deploy
```

### 🤖 ربات تلگرام + مینی‌اپ، هر دو روی یه Worker

1. تو [@BotFather](https://t.me/BotFather) با دستور `/newbot` یه ربات بساز و توکنش رو بردار (یه رشته شبیه `123456789:AAH...`).
2. توکن رو به Worker بده:
   - **از داشبورد:** Worker → **Settings → Variables and Secrets → Add → Secret**؛ اسمش رو بذار **`TELEGRAM_BOT_TOKEN`** و مقدارش رو همون توکن بذار → **Save/Deploy**.
   - **از ترمینال:** `npx wrangler secret put TELEGRAM_BOT_TOKEN`
3. یه بار این آدرس رو باز کن (GET کافیه) تا Worker توکن رو چک کنه و خودش وب‌هوک ربات، دکمهٔ **Play** و دستورهای `/play` و `/help` رو ثبت کنه:
   `https://micro-arcade.<your-subdomain>.workers.dev/api/telegram/setup`
   جواب موفقش یه چیزی شبیه اینه:
   ```json
   {
     "ok": true,
     "bot": "@YourBot",
     "webhook_url": "https://.../api/telegram/webhook",
     "menu_button": { "type": "web_app", "text": "Play", "web_app": { "url": "https://.../" } },
     "commands": ["/play", "/help"]
   }
   ```
4. برو تو چت رباتت: `/start` یا `/play` بفرست یا دکمهٔ **Play** رو بزن؛ ربات به زبان تلگرامت (فارسی یا انگلیسی) جواب می‌ده و بازی باز می‌شه.
5. اگه ترجیح می‌دی دستی باشه، تو BotFather دستور `/newapp` رو بزن و همون آدرس Worker رو بده.

> ربات هم مثل خود بازی روی همون Worker اجرا می‌شه؛ نه پروسه‌ای که همیشه روشن بمونه، نه سروری برای polling. توکن فقط تو Secretهای Worker می‌مونه و هیچ‌وقت به مرورگر فرستاده نمی‌شه. بدون توکن هم سایت و بازی عادی کار می‌کنن؛ `/api/telegram/setup` فقط می‌گه `telegram_not_configured`.

## 🧠 پشت پرده چطوریه؟

1. **فرانت‌اند ساده و استاتیک:** بازی‌ها با Canvas 2D اجرا می‌شن، صداها با WebAudio ساخته می‌شن و کل خروجی `dist/` از سرورهای لبهٔ Cloudflare سرو می‌شه.
2. **فقط یه Worker:** مسیرهای `/api/*` توکن امضاشدهٔ HMAC می‌سازن، امتیازها رو چک می‌کنن، می‌ریزنشون تو D1 و جدول روزانه و کلی رو برمی‌گردونن.
3. **همیشه قابل بازی:** اگه Worker در دسترس نباشه، بازی با بذر محلی ادامه پیدا می‌کنه و امتیازها موقتاً رو خود مرورگر می‌مونن.
4. **ربات هم همون‌جاست:** با ست‌کردن `TELEGRAM_BOT_TOKEN`، مسیر `/api/telegram/webhook` پیام‌های تلگرام رو می‌گیره و ربات با یه دکمهٔ Play جواب می‌ده.

## 📚 بعدش کجا رو ببینم؟

- 📖 [راهنمای کامل دیپلوی بدون دستور (فارسی)](DEPLOY_DASHBOARD_FA.md)
- 🎬 [کیت ساخت ویدیو، تامبنیل و سناریو](VIDEO_KIT.md)
- 🗂️ [نسخهٔ انگلیسی README](README.en.md)
- 🧩 [dashboard/worker.js](dashboard/worker.js) — فایل تک‌تیکه برای آپلود تو داشبورد

## 📄 مجوز

کد پروژه با مجوز **MIT** منتشر شده — [LICENSE](LICENSE). فونت‌های Bricolage Grotesque، Space Grotesk، DM Mono و Vazirmatn هم با مجوز SIL OFL داخل پروژه هستن.

</div>

<div align="center">

**با ❤️ برای تلگرام و وب ساخته شده**

</div>
