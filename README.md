<div align="center">

# 🎮 MICRO ARCADE

**۵ بازی جمع‌وجور. ۰ سرور. ۱ ورکر.**

یک مینی‌اپ تلگرامی با پنج بازی، بدون سرور؛ با یک Cloudflare Worker و جدول امتیاز روی D1. هم داخل تلگرام کار می‌کند، هم در مرورگر.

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

## ✨ میکرو آرکید چیست؟

یک مینی‌اپ تلگرامی با پنج بازی مختلف که روی یک Cloudflare Worker اجرا می‌شود؛ بدون VPS، بدون داکر و بدون توکن ربات در فرانت‌اند. توکن ربات فقط در Secretهای Worker نگه داشته می‌شود.

🎮 **پنج بازی، پنج سبک:** تایمینگ، فیزیک، ریتم، رفلکس و دقت؛ همه با یک انگشت.

⚡ **حجم کم:** کل سایت حدود ۰٫۷ مگابایت است؛ گرافیک با `Canvas` و `SVG` کشیده می‌شود و صداها با `WebAudio` ساخته می‌شوند.

🏆 **جدول امتیاز:** Worker هر دور را امضا می‌کند، امتیاز را در `D1` ذخیره می‌کند و جدول روزانه و کلی را برمی‌گرداند.

🌍 **دو زبانه:** رابط فارسی راست‌به‌چپ و رابط انگلیسی.

🕹️ **خارج از تلگرام هم کار می‌کند:** در مرورگر، موبایل یا یک هاست استاتیک.

🤖 **ربات روی همان Worker:** با ثبت توکن ربات، Worker وبهوک را ثبت می‌کند، به `/start` و `/play` در چت خصوصی جواب می‌دهد و دکمهٔ `Play` را به بازی وصل می‌کند.

---

## 🕹️ پنج بازی

| # | بازی | سبک | کنترل | توضیح |
|---|---|---|---|---|
| ۰۱ | **کباب‌چی** (Kabob Rush) | تایمینگ | لمس · `1 2 3` · `Space` | هر سیخ را دقیقاً در ناحیهٔ سبز برگردان؛ هر دو طرف کامل = پاداش آشپز |
| ۰۲ | **گردباد کوچک** (Tiny Tornado) | فیزیک و رشد | کشیدن · `WASD` یا کلیدهای جهت | از یک برگ شروع کن و کل شهر بازی را ببلع؛ چرخ‌فلک را هم قبل از پایان وقت بخور |
| ۰۳ | **سوموی جیبی** (Pocket Sumo) | ریتم و رفلکس | لمس · `Space` / `Enter` | روی ضرب بزن و با «دوکوی» حریف را از حلقه بیرون بینداز |
| ۰۴ | **خفاش پژواک** (Echo Bat) | رفلکس و حافظه | نگه‌داشتن · `Space` یا لمس | غار تاریک است؛ هر بار که صدا می‌دهی، دیوارها و کرم‌های شب‌تاب برای یک لحظه پیدا می‌شوند |
| ۰۵ | **آرایشگاه پشمی** (Woolly Barber) | دقت و آرامش | کشیدن موس · `Space` / `Enter` | پشم‌های بیرون خط را بچین و زودتر از بقیه `DONE` را بزن |

<p align="center">
  <img src="docs/screenshots/game-kabob.png" width="24%" alt="کباب‌چی" />
  <img src="docs/screenshots/game-tornado.png" width="24%" alt="گردباد کوچک" />
  <img src="docs/screenshots/game-sumo.png" width="24%" alt="سوموی جیبی" />
  <img src="docs/screenshots/game-woolly-trim.png" width="24%" alt="آرایشگاه پشمی" />
</p>

هر روز یک چالش مشترک است: بذر هر پنج بازی از تاریخ UTC ساخته می‌شود؛ پس همه در یک روز همان زمین، غار، ریتم و ترتیب گوسفندها را می‌بینند.

---

## 🚀 راه‌اندازی

### 🌐 روش اول: بدون ترمینال، فقط با موس

فایل آمادهٔ [`dashboard/worker.js`](dashboard/worker.js) هم Worker را دارد و هم کل سایت را.

**گام ۱:** در داشبورد Cloudflare به مسیر `Workers & Pages → Create → Create Worker` برو، نام `micro-arcade` را بگذار و `Deploy` را بزن.

**گام ۲:** وارد `Edit code` شو، در `Explorer` فایل پیش‌فرض `worker.js` را حذف کن، سپس `Upload` را بزن و فایل آماده را آپلود کن و `Deploy` را بزن.

**گام ۳:** از مسیر `Storage & Databases → D1 SQL Database` یک دیتابیس با نام `micro-arcade-db` بساز. جدول‌ها در اولین استفاده خودکار ساخته می‌شوند.

**گام ۴:** در Worker به مسیر `Settings → Bindings → Add → D1 database` برو؛ نام متغیر را `DB` و دیتابیس را `micro-arcade-db` انتخاب کن و `Save/Deploy` را بزن.

**گام ۵:** اختیاری است؛ در `Settings → Variables and Secrets` یک Secret با نام `ARCADE_SECRET` اضافه کن.

بعد از اتصال D1، نشانگر وضعیت بالای صفحه سبز می‌شود و `D1 LIVE` را نشان می‌دهد.

راهنمای کامل با جزئیات، عیب‌یابی و ساخت ربات در BotFather: **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)**

### 💻 روش دوم: اجرا روی سیستم خودت

برای اجرا به `Node.js 20+` و `npm` نیاز داری.

<div dir="ltr" align="left">

```bash
npm install
npm run build
npm run preview
```

</div>

پیش‌نمایش روی `http://localhost:4173` بالا می‌آید و بدون بک‌اند هم کار می‌کند. برای اجرای Worker و `D1` محلی:

<div dir="ltr" align="left">

```bash
npm run db:migrate:local
npm run worker:dev
```

</div>

### ⚡ روش سوم: دیپلوی با Wrangler

<div dir="ltr" align="left">

```bash
npx wrangler login
npx wrangler d1 create micro-arcade-db
npm run build
npm run db:migrate:remote
npx wrangler secret put ARCADE_SECRET
npm run worker:deploy
```

</div>

مقدار `database_id` که دستور `d1 create` چاپ می‌کند را در `wrangler.jsonc` بگذار. ست‌کردن `ARCADE_SECRET` هم توصیه می‌شود.

---

## 🤖 ربات تلگرام روی همان Worker

ربات و مینی‌اپ هر دو با یک Worker اجرا می‌شوند؛ بدون سرور جدا و بدون پروسهٔ polling.

**۱) ساخت ربات:** در [@BotFather](https://t.me/BotFather) دستور `/newbot` را بزن و توکن ربات را کپی کن؛ چیزی شبیه `123456789:AAH...` است.

**۲) دادن توکن به Worker:** در Worker به مسیر `Settings → Variables and Secrets → Add → Secret` برو؛ نام را `TELEGRAM_BOT_TOKEN` و مقدار را توکن بگذار و `Save/Deploy` را بزن. برای روش ترمینالی:

<div dir="ltr" align="left">

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
```

</div>

**۳) فعال‌سازی:** این آدرس را یک بار باز کن:

<div dir="ltr" align="left">

```text
https://<your-worker>.workers.dev/api/telegram/setup
```

</div>

این Worker توکن را با تلگرام چک می‌کند، وبهوک را روی مسیر `/api/telegram/webhook` ثبت می‌کند، دکمهٔ `Play` را به بازی وصل می‌کند و دستورهای `/play` و `/help` را ثبت می‌کند.

**۴) تست:** در چت ربات `/start` یا `/play` بفرست، یا دکمهٔ `Play` را بزن؛ ربات به زبان تلگرامت جواب می‌دهد و بازی باز می‌شود.

برای روش دستی، در BotFather دستور `/newapp` را بزن و آدرس Worker را بده.

> توکن ربات فقط در Secretهای Worker می‌ماند و به مرورگر فرستاده نمی‌شود. بدون توکن هم سایت و بازی کار می‌کنند؛ در این حالت `/api/telegram/setup` پاسخ `telegram_not_configured` می‌دهد.

---

## 🧠 نحوهٔ کار

**فرانت‌اند استاتیک:** بازی‌ها با `Canvas 2D` اجرا می‌شوند، صداها با `WebAudio` ساخته می‌شوند و خروجی `dist/` از لبهٔ Cloudflare سرو می‌شود.

**یک Worker:** مسیرهای `/api/*` توکن امضاشدهٔ HMAC می‌سازند، امتیاز را بررسی و در `D1` ذخیره می‌کنند و جدول امتیاز را برمی‌گردانند.

**ربات اختیاری:** با ست‌کردن `TELEGRAM_BOT_TOKEN`، مسیر `/api/telegram/webhook` پیام‌های تلگرام را دریافت می‌کند و ربات با یک دکمهٔ بازی جواب می‌دهد.

**بدون بک‌اند:** اگر Worker در دسترس نباشد، بازی با بذر محلی ادامه پیدا می‌کند و امتیازها در مرورگر می‌مانند.

---

## 📚 مستندات بیشتر

📖 [راهنمای کامل دیپلوی بدون دستور به فارسی](DEPLOY_DASHBOARD_FA.md)

🎬 [کیت ساخت ویدیو، تامبنیل و سناریو](VIDEO_KIT.md)

🌐 [نسخهٔ انگلیسی README](README.en.md)

🧩 فایل تک‌تیکهٔ [`dashboard/worker.js`](dashboard/worker.js) برای آپلود در داشبورد

---

## 📄 مجوز

مجوز پروژه **MIT** است؛ [فایل مجوز](LICENSE) را ببین. فونت‌های Bricolage Grotesque، Space Grotesk، DM Mono و Vazirmatn با مجوز SIL OFL همراه پروژه هستند.

</div>

<div align="center">

**ساخته‌شده با ❤️ برای تلگرام و وب**

</div>
