<div align="center">

# 🎮 MICRO ARCADE

**۵ بازی کوچک. ۰ سرور. ۱ ورکر.**

مینی‌اپ تلگرامی و وب با پنج بازی اصیل و یک‌انگشتی — کاملاً استاتیک روی یک Cloudflare Worker، با جدول امتیاز آنلاین روی D1.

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

**میکرو آرکید** یک مینی‌اپ تلگرامی است که در هر مرورگر مدرن هم اجرا می‌شود: پنج بازی کوچک و کاملاً اصیل، با یک Worker و بدون هیچ سروری. نه VPS، نه داکر، نه توکن ربات در فرانت‌اند.

- 🎯 **پنج بازی، پنج سبک متفاوت** — تایمینگ، فیزیک، ریتم، رفلکس و دقت؛ همه با یک انگشت.
- ⚡ **کاملاً استاتیک + یک Worker** — خروجی حدود ۰٫۷ مگابایت؛ بدون تصویر و فایل صوتی، چون همه‌چیز با Canvas، SVG و WebAudio ساخته می‌شود.
- 🏆 **جدول امتیاز واقعی** — Worker توکن هر دور را امضا می‌کند، امتیاز را در D1 ذخیره می‌کند و جدول روزانه و کلی را برمی‌گرداند.
- 🌍 **دوزبانه** — رابط فارسی و انگلیسی با چیدمان RTL و اعداد و تاریخ فارسی.
- 🕹️ **بیرون از تلگرام هم بازی می‌شود** — در مرورگر، موبایل یا حتی یک هاست استاتیک بدون بک‌اند.

## 🕹️ پنج بازی

| # | بازی | سبک | کنترل | خلاصه |
|---|---|---|---|---|
| ۰۱ | **کباب‌چی** · Kabob Rush | تایمینگ | لمس · `1 2 3` · `Space` | سیخ را دقیقاً در ناحیهٔ سبز برگردان؛ هر دو طرف بی‌نقص = پاداش آشپز |
| ۰۲ | **گردباد کوچک** · Tiny Tornado | فیزیک و رشد | کشیدن · `WASD` یا کلیدها | از یک برگ شروع کن و کل شهر بازی را ببلع؛ چرخ‌فلک را قبل از پایان زمان بخور |
| ۰۳ | **سوموی جیبی** · Pocket Sumo | ریتم و رفلکس | لمس · `Space` / `Enter` | روی ضرب بزن و با «دوکوی» حریف را از حلقه بیرون بینداز |
| ۰۴ | **خفاش پژواک** · Echo Bat | رفلکس و حافظه | نگه‌داشتن · `Space` یا لمس | غار تاریک است؛ هر پژواک دیوارها و کرم‌های شب‌تاب را نشان می‌دهد |
| ۰۵ | **آرایشگاه پشمی** · Woolly Barber | دقت و آرامش | کشیدن موس · `Space` / `Enter` | پشم‌های بیرون خط را بچین و زودتر از همه DONE بزن |

<p align="center">
  <img src="docs/screenshots/game-kabob.png" width="24%" alt="کباب‌چی" />
  <img src="docs/screenshots/game-tornado.png" width="24%" alt="گردباد کوچک" />
  <img src="docs/screenshots/game-sumo.png" width="24%" alt="سوموی جیبی" />
  <img src="docs/screenshots/game-woolly-trim.png" width="24%" alt="آرایشگاه پشمی" />
</p>

هر روز یک چالش مشترک: بذر هر پنج بازی از تاریخ UTC ساخته می‌شود، پس همه در یک روز یک زمین، غار، ریتم و ترتیب گوسفندان را تجربه می‌کنند.

## 🚀 آموزش راه‌اندازی

### 🌐 روش اول: بدون هیچ دستور (فقط با موس)

سریع‌ترین راه؛ مناسب وقتی نمی‌خواهی ترمینال باز کنی. فایل آمادهٔ [`dashboard/worker.js`](dashboard/worker.js) هم Worker و هم کل سایت را در خودش دارد.

1. در داشبورد Cloudflare به **Workers & Pages → Create → Create Worker** برو، اسمش را `micro-arcade` بگذار و **Deploy** کن.
2. وارد **Edit code** شو → در `Explorer` فایل پیش‌فرض `worker.js` را حذف کن → راست‌کلیک → **Upload** → فایل `dashboard/worker.js` را آپلود کن → **Deploy**.
3. از منوی **Storage & Databases → D1 SQL Database** یک دیتابیس با نام `micro-arcade-db` بساز. جدول‌ها خودشان در اولین استفاده ساخته می‌شوند.
4. در Worker به **Settings → Bindings → Add → D1 database** برو: نام متغیر را **`DB`** و دیتابیس را `micro-arcade-db` انتخاب کن → **Save/Deploy**.
5. (توصیه‌شده) در **Settings → Variables and Secrets** یک Secret با نام `ARCADE_SECRET` اضافه کن.

سایت از همان اول کار می‌کند؛ بعد از اتصال D1، نشانگر بالای صفحه سبز می‌شود: `WORKER ONLINE · D1 LIVE`.

راهنمای کامل قدم‌به‌قدم با نام همهٔ دکمه‌ها، ساخت ربات در BotFather و عیب‌یابی: **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)**

### 💻 روش دوم: اجرا روی سیستم خودت

پیش‌نیاز: **Node.js 20+** و `npm`.

```bash
npm install
npm run build
npm run preview        # http://localhost:4173 — بدون بک‌اند هم بازی می‌کند
```

اگر Worker و D1 محلی را هم می‌خواهی:

```bash
npm run db:migrate:local
npm run worker:dev     # http://localhost:8787
```

### ⚡ روش سوم: دیپلوی با Wrangler

```bash
npx wrangler login
npx wrangler d1 create micro-arcade-db   # database_id را در wrangler.jsonc بگذار
npm run build
npm run db:migrate:remote
npx wrangler secret put ARCADE_SECRET     # توصیه‌شده
npm run worker:deploy
```

### ✈️ افزودن به تلگرام

در [@BotFather](https://t.me/BotFather) دستور `/newapp` را بزن و آدرس Worker (یا دامنهٔ اختصاصی‌ات) را به‌عنوان Mini App ثبت کن. به توکن ربات نیازی نیست.

## 🧠 چطور کار می‌کند؟

1. **فرانت‌اند استاتیک:** بازی‌ها با Canvas 2D اجرا می‌شوند، صداها با WebAudio ساخته می‌شوند و خروجی `dist/` از لبهٔ Cloudflare سرو می‌شود.
2. **یک Worker کوچک:** مسیرهای `/api/*` توکن امضاشدهٔ HMAC می‌سازند، امتیاز را بررسی و در D1 ذخیره می‌کنند و جدول امتیاز روزانه/کلی را برمی‌گردانند.
3. **همیشه بازی می‌کند:** اگر Worker در دسترس نباشد، بذر روز و جدول امتیاز به‌صورت محلی در مرورگر ساخته می‌شوند.

## 📚 بیشتر بخوانید

- 📖 [راهنمای کامل دیپلوی بدون دستور (فارسی)](DEPLOY_DASHBOARD_FA.md)
- 🎬 [کیت ساخت ویدیو، تامبنیل و سناریو](VIDEO_KIT.md)
- 🗂️ [نسخهٔ انگلیسی README](README.en.md)
- 🧩 [dashboard/worker.js](dashboard/worker.js) — فایل تک‌تکه برای آپلود در داشبورد

## 📄 مجوز

کد زیر مجوز **MIT** است — [LICENSE](LICENSE). فونت‌های Bricolage Grotesque، Space Grotesk، DM Mono و Vazirmatn با مجوز SIL OFL در پروژه بسته‌بندی شده‌اند.

</div>

<div align="center">

**ساخته‌شده با ❤️ برای تلگرام و وب**

</div>
