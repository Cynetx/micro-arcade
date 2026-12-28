<div align="center">

# 🎮 MICRO ARCADE

**۵ بازی جمع‌وجور. ۰ سرور. ۱ ورکر.**

یک بازی مینی‌اپ داخل ربات‌های تلگرام (Telegram Mini App) با پنج بازی؛ ربات و بازی هر دو روی یک Cloudflare Worker اجرا می‌شوند — بدون VPS، بدون سرور و بدون توکن ربات در فرانت‌اند.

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

میکرو آرکید یک **بازی مینی‌اپ داخل ربات تلگرام** است: پنج بازی مختلف که داخل ربات باز می‌شوند و ربات هم روی همان Cloudflare Worker اجرا می‌شود. بدون VPS، بدون داکر و بدون توکن ربات در فرانت‌اند؛ توکن ربات فقط در Secretهای Worker نگه داشته می‌شود.

🎮 **پنج بازی، پنج سبک:** تایمینگ، فیزیک، ریتم، رفلکس و دقت؛ همه با یک انگشت.

🤖 **ربات و بازی با هم روی یک Worker:** ربات به `/start`، `/play` و `/help` در چت خصوصی جواب می‌دهد و دکمهٔ `Play` را برای باز کردن بازی می‌فرستد.

🏆 **جدول امتیاز:** Worker هر دور را امضا می‌کند، امتیاز را در `D1` ذخیره می‌کند و جدول روزانه و کلی را برمی‌گرداند.

⚡ **حجم کم:** کل بازی حدود ۰٫۷ مگابایت است؛ گرافیک با `Canvas` و `SVG` کشیده می‌شود و صداها با `WebAudio` ساخته می‌شوند.

🌍 **دو زبانه:** رابط فارسی راست‌به‌چپ و رابط انگلیسی.

🕹️ **در مرورگر هم باز می‌شود:** اگر لینک Worker را بیرون تلگرام باز کنی، بازی‌ها بدون بک‌اند هم کار می‌کنند.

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

## 🚀 راه‌اندازی کامل: از صفر تا ربات تلگرام

همهٔ کارها را می‌شود فقط با موس در داشبورد Cloudflare انجام داد؛ نه ترمینال لازم است، نه نصب Node. فایل آمادهٔ [`dashboard/worker.js`](dashboard/worker.js) هم ربات را دارد، هم کل بازی را.

**گام ۱ — ساخت Worker:** در داشبورد Cloudflare به مسیر `Workers & Pages → Create → Create Worker` برو، نام `micro-arcade` را بگذار و `Deploy` را بزن.

**گام ۲ — آپلود بازی:** وارد `Edit code` شو؛ در `Explorer` فایل پیش‌فرض `worker.js` را حذف کن، `Upload` را بزن و فایل `dashboard/worker.js` را آپلود کن، بعد `Deploy` را بزن.

**گام ۳ — ساخت دیتابیس D1:** از مسیر `Storage & Databases → D1 SQL Database` یک دیتابیس با نام `micro-arcade-db` بساز. جدول‌ها در اولین استفاده خودکار ساخته می‌شوند.

**گام ۴ — اتصال D1 به Worker:** در Worker به مسیر `Settings → Bindings → Add → D1 database` برو؛ نام متغیر را `DB` و دیتابیس را `micro-arcade-db` انتخاب کن و `Save/Deploy` را بزن.

**گام ۵ — رمز امضا:** در `Settings → Variables and Secrets` یک Secret با نام `ARCADE_SECRET` بساز (توصیه می‌شود). بعد از این گام، نشانگر وضعیت بالای بازی سبز می‌شود و `D1 LIVE` را نشان می‌دهد.

**گام ۶ — ساخت ربات تلگرام:** در [@BotFather](https://t.me/BotFather) دستور `/newbot` را بزن و توکن ربات را کپی کن؛ چیزی شبیه `123456789:AAH...` است.

**گام ۷ — دادن توکن ربات به Worker:** در Worker به مسیر `Settings → Variables and Secrets → Add → Secret` برو؛ نام را `TELEGRAM_BOT_TOKEN` و مقدار را توکن بگذار و `Save/Deploy` را بزن.

**گام ۸ — فعال‌سازی ربات:** این آدرس را یک بار باز کن:

<div dir="ltr" align="left">

```text
https://<your-worker>.workers.dev/api/telegram/setup
```

</div>

این Worker توکن را با تلگرام چک می‌کند، وبهوک را روی مسیر `/api/telegram/webhook` ثبت می‌کند، دکمهٔ `Play` را به بازی وصل می‌کند و دستورهای `/play` و `/help` را ثبت می‌کند.

**گام ۹ — شروع بازی در تلگرام:** در چت ربات `/start` یا `/play` بفرست، یا دکمهٔ `Play` را بزن؛ ربات به زبان تلگرامت جواب می‌دهد و بازی باز می‌شود.

اگر بخواهی مینی‌اپ را دستی ثبت کنی، در BotFather دستور `/newapp` را بزن و آدرس Worker را بده.

> توکن ربات فقط در Secretهای Worker می‌ماند و به مرورگر فرستاده نمی‌شود. بدون توکن ربات، خود بازی در مرورگر کار می‌کند ولی ربات جواب نمی‌دهد؛ در این حالت `/api/telegram/setup` پاسخ `telegram_not_configured` می‌دهد. اگر بعداً ربات را عوض کردی، توکن جدید را بگذار و دوباره آدرس فعال‌سازی را باز کن.

راهنمای کامل با جزئیات، عیب‌یابی و همهٔ دکمه‌های Cloudflare: **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)**

### 💻 اجرا و دیپلوی با ترمینال (برای توسعه)

برای اجرا روی سیستم خودت به `Node.js 20+` و `npm` نیاز داری:

<div dir="ltr" align="left">

```bash
npm install
npm run build
npm run preview
```

</div>

پیش‌نمایش روی `http://localhost:4173` بالا می‌آید. برای اجرای Worker و `D1` محلی:

<div dir="ltr" align="left">

```bash
npm run db:migrate:local
npm run worker:dev
```

</div>

برای دیپلوی با Wrangler:

<div dir="ltr" align="left">

```bash
npx wrangler login
npx wrangler d1 create micro-arcade-db
npm run build
npm run db:migrate:remote
npx wrangler secret put ARCADE_SECRET
npx wrangler secret put TELEGRAM_BOT_TOKEN
npm run worker:deploy
```

</div>

مقدار `database_id` که دستور `d1 create` چاپ می‌کند را در `wrangler.jsonc` بگذار. بعد از دیپلوی یک بار آدرس `/api/telegram/setup` را روی دامنهٔ Worker باز کن تا ربات فعال شود. ست‌کردن `ARCADE_SECRET` هم توصیه می‌شود.

---

## 🧠 نحوهٔ کار

**فرانت‌اند استاتیک:** بازی‌ها با `Canvas 2D` اجرا می‌شوند، صداها با `WebAudio` ساخته می‌شوند و خروجی `dist/` از لبهٔ Cloudflare سرو می‌شود.

**یک Worker:** مسیرهای `/api/*` توکن امضاشدهٔ HMAC می‌سازند، امتیاز را بررسی و در `D1` ذخیره می‌کنند و جدول امتیاز را برمی‌گردانند.

**ربات تلگرام:** با ست‌کردن `TELEGRAM_BOT_TOKEN`، مسیر `/api/telegram/webhook` پیام‌های تلگرام را دریافت می‌کند و ربات با یک دکمهٔ بازی جواب می‌دهد؛ نه سرور جدا لازم است نه polling.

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
