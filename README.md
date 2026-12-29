<div align="center">

# 🎮 MICRO ARCADE

**۵ بازی جمع‌وجور. ۰ سرور. ۱ ورکر.**

یک بازی مینی‌اپ داخل ربات تلگرام با پنج بازی؛ هم ربات و هم بازی روی یک Cloudflare Worker اجرا می‌شوند، بدون سرور و بدون اینکه توکن ربات به مرورگر برود.

[![Telegram Mini App](https://img.shields.io/badge/Telegram-Mini%20App-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://core.telegram.org/bots/webapps)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Cloudflare D1](https://img.shields.io/badge/Cloudflare-D1-F38020?style=for-the-badge&logo=sqlite&logoColor=white)](https://developers.cloudflare.com/d1/)
[![MIT License](https://img.shields.io/badge/License-MIT-2E7D32?style=for-the-badge)](LICENSE)
[![Bilingual UI](https://img.shields.io/badge/UI-English%20%7C%20Persian-F2B33D?style=for-the-badge)](#)

**🇮🇷 فارسی · [🇬🇧 English](README.en.md)**

</div>

<div align="center">
  <img src="docs/screenshots/hub-persian.png" alt="صفحهٔ اصلی میکرو آرکید به زبان فارسی" width="100%" />
</div>

<div dir="rtl">

## ✨ میکرو آرکید چیست؟

میکرو آرکید یک **بازی مینی‌اپ داخل ربات تلگرام** است: پنج بازی مختلف که داخل ربات باز می‌شوند. ربات و بازی هر دو روی یک Cloudflare Worker اجرا می‌شوند؛ نه سرور جدا لازم است، نه توکن ربات به مرورگر می‌رود.

🎮 **پنج بازی، پنج سبک:** تایمینگ، فیزیک، ریتم، رفلکس و دقت؛ همه با یک انگشت.

🤖 **ربات و بازی با هم روی یک Worker:** ربات به `/start`، `/play` و `/help` در چت خصوصی جواب می‌دهد و دکمهٔ `Play` را می‌فرستد تا بازی باز شود.

🏆 **جدول امتیاز:** امتیازها در `D1` ذخیره می‌شوند و جدول روزانه و کلی در تلگرام نمایش داده می‌شود.

⚡ **حجم کم:** کل بازی حدود ۰٫۷ مگابایت است و عکس یا فایل صوتی جدا ندارد؛ گرافیک با `Canvas` و `SVG` کشیده می‌شود و صداها همان لحظه با `WebAudio` ساخته می‌شوند.

🌍 **دو زبانه:** رابط فارسی راست‌به‌چپ و رابط انگلیسی.

🕹️ **در مرورگر هم باز می‌شود:** اگر لینک بازی را بیرون تلگرام باز کنی، پنج بازی بدون ربات هم کار می‌کنند.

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

بازی‌های هر روز برای همه یکسان شروع می‌شوند؛ یعنی رکورد امروز تو با رکورد بقیه در همان روز مقایسه می‌شود.

---

## 🎨 پرامپت‌ساز بازی (Dream Prompt Studio)

می‌خواهی بازی خودت را بسازی؟ صفحهٔ [پرامپت‌ساز](public/prompt-generator/index.html) اطلاعات بازی‌ات را می‌گیرد — ایده، ژانر، تم، کنترل‌ها، چیزهایی که می‌خواهی یا نمی‌خواهی — و یک پرامپت کامل و حرفه‌ای می‌سازد. همان پرامپت را به هر هوش مصنوعی بده تا بازی‌ات را به‌صورت **یک فایل `worker.js`** مناسب Cloudflare Workers بسازد؛ بدون فایل اضافه، بدون `npm` و بدون بیلد.

بعد از دیپلوی Worker، همین صفحه روی آدرس `https://<آدرس-ورکر>/prompt-generator/` هم باز می‌شود.

---

## 🚀 راه‌اندازی کامل: از صفر تا ربات تلگرام

همهٔ کارها را می‌شود فقط با موس در داشبورد Cloudflare انجام داد؛ نه ترمینال لازم است، نه نصب Node.

**فایل موردنیاز:** فقط همین یک فایل را دانلود کن: [`dashboard/worker.js`](https://github.com/Cynetx/micro-arcade/blob/main/dashboard/worker.js) — [⬇️ دانلود مستقیم](https://raw.githubusercontent.com/Cynetx/micro-arcade/main/dashboard/worker.js). این فایل هم ربات را دارد، هم کل بازی را. فایل‌های zip یا `worker/index.ts` برای آپلود در داشبورد مناسب نیستند؛ `worker/index.ts` فقط سورس برای Wrangler است و کد آمادهٔ Cloudflare Worker همان `dashboard/worker.js` است.

**گام ۱ — ساخت Worker:** در داشبورد Cloudflare به مسیر `Workers & Pages → Create → Create Worker` برو، نام `micro-arcade` را بگذار و `Deploy` را بزن.

**گام ۲ — گذاشتن فایل در Cloudflare:** وارد `Edit code` شو؛ در `Explorer` فایل پیش‌فرض `worker.js` را حذف کن. حالا یکی از این دو راه را برو:

**راه اول — آپلود فایل:** روی `Upload` بزن و همان فایل `dashboard/worker.js` را که دانلود کردی انتخاب کن. مطمئن شو اسمش `worker.js` است.

**راه دوم — کپی کد:** لینک [دانلود مستقیم](https://raw.githubusercontent.com/Cynetx/micro-arcade/main/dashboard/worker.js) را باز کن، همهٔ کد را انتخاب و کپی کن و داخل ادیتور `worker.js` در Cloudflare بچسبان.

در هر دو حالت در آخر `Deploy` را بزن.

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

این Worker توکن را بررسی می‌کند و ربات را به بازی وصل می‌کند: آدرس دریافت پیام‌ها را روی مسیر `/api/telegram/webhook` ثبت می‌کند، دکمهٔ `Play` را می‌سازد و دستورهای `/play` و `/help` را اضافه می‌کند.

**گام ۹ — شروع بازی در تلگرام:** در چت ربات `/start` یا `/play` بفرست، یا دکمهٔ `Play` را بزن؛ ربات به زبان تلگرامت جواب می‌دهد و بازی باز می‌شود.

اگر بخواهی مینی‌اپ را دستی ثبت کنی، در BotFather دستور `/newapp` را بزن و آدرس Worker را بده.

> توکن ربات فقط در Secretهای Worker می‌ماند و به مرورگر فرستاده نمی‌شود. اگر توکن را نگذاری، بازی در مرورگر کار می‌کند ولی ربات جواب نمی‌دهد. اگر بعداً ربات را عوض کردی، توکن جدید را بگذار و دوباره آدرس فعال‌سازی را باز کن.

### 🛠 پنل ادمین و عضویت اجباری کانال

**۱) ثبت آیدی عددی ادمین‌ها:** آیدی عددی تلگرامت را پیدا کن (مثلاً از ربات `@userinfobot`). در Worker به مسیر `Settings → Variables and Secrets` برو، یک Secret یا Variable با نام `ADMIN_IDS` بساز و آیدی عددی را داخلش بگذار. برای چند ادمین، آیدی‌ها را با کاما جدا کن: `111111111,222222222`. مثل توکن ربات، این مقدار فقط در Worker می‌ماند.

**۲) باز کردن پنل ادمین:** در چت خصوصی ربات `/start` را بفرست؛ زیر پیام ربات یک دکمهٔ «🛠 پنل ادمین» می‌بینی که فقط برای ادمین‌ها نمایش داده می‌شود. روی آن بزن تا پنل باز شود.

پنل ادمین وضعیت عضویت اجباری، کانال، لینک عضویت و اتصال D1 را نشان می‌دهد و این دکمه‌ها را دارد: «✅ فعال کردن عضویت اجباری» یا «⛔ غیرفعال کردن عضویت اجباری»، «📢 تنظیم کانال»، «🔗 تنظیم لینک عضویت»، «🔄 بروزرسانی» و «✖️ بستن».

**۳) تنظیم کانال و لینک (فقط با دکمه):** روی «📢 تنظیم کانال» بزن و بعد یوزرنیم یا آیدی عددی کانال را بفرست؛ مثلاً `@mychannel` یا `-1001234567890`. برای کانال عمومی لینک عضویت خودکار ساخته می‌شود. برای کانال خصوصی روی «🔗 تنظیم لینک عضویت» بزن و لینک دعوت را بفرست؛ مثلاً `https://t.me/+invite`. وقتی خواستی عضویت اجباری را روشن یا خاموش کنی، دکمهٔ فعال/غیرفعال کردن را در پنل بزن. برای لغو وسط کار هم دکمهٔ «✖️ لغو» هست.

**عضویت اجباری چطور کار می‌کند؟** وقتی فعال باشد، کاربری که عضو کانال نیست به‌جای جواب‌گرفتن از ربات پیام «اول عضو کانال شو» را با دکمهٔ «عضو شدم» می‌بیند. اگر بازی را از داخل تلگرام باز کند هم یک صفحهٔ «برای بازی اول عضو کانال شو» نمایش داده می‌شود تا وقتی عضو شود. ادمین‌ها از این قانون مستثنا هستند. برای بررسی عضویت، ربات باید ادمین کانال باشد. تنظیمات پنل در جدول `settings` دیتابیس `D1` ذخیره می‌شوند؛ بدون D1 تغییرات ذخیره نمی‌شوند.

**مقادیر پیش‌فرض (اختیاری):** می‌توانی در `Variables and Secrets` مقدارهای `FORCE_JOIN_ENABLED`، `FORCE_JOIN_CHANNEL` و `FORCE_JOIN_URL` را هم بگذاری؛ تنظیمات پنل ادمین روی این مقادیر اولویت دارد.

> بعد از آپدیت Worker، یک بار آدرس `/api/telegram/setup` را باز کن تا وبهوک با دکمه‌های اینلاین (`callback_query`) دوباره ثبت شود. از این نسخه به بعد با ارسال `/start` یا هر پیام ادمین، وبهوک خودکار هم به‌روز می‌شود.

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

## 🧠 چطور کار می‌کند؟

**بازی در مرورگر:** گرافیک بازی‌ها با `Canvas 2D` کشیده می‌شود و صداها با `WebAudio` ساخته می‌شوند؛ فایل‌های بازی از سرورهای Cloudflare لود می‌شوند.

**ذخیرهٔ امتیاز:** Worker هر امتیاز را بررسی می‌کند، در `D1` ذخیره می‌کند و جدول روزانه و کلی را برمی‌گرداند.

**ربات تلگرام:** بعد از گذاشتن توکن ربات، پیام‌های تلگرام به همان Worker می‌آیند و ربات با یک دکمهٔ بازی جواب می‌دهد؛ به سرور جدا یا برنامهٔ همیشه‌روشن نیازی نیست.

**اگر Worker قطع باشد:** بازی‌ها با نسخهٔ محلی ادامه پیدا می‌کنند و امتیازها موقتاً در مرورگر ذخیره می‌شوند.

---

## 📚 مستندات بیشتر

📖 [راهنمای کامل دیپلوی بدون دستور به فارسی](DEPLOY_DASHBOARD_FA.md)

🎬 [کیت ساخت ویدیو، تامبنیل و سناریو](VIDEO_KIT.md)

🌐 [نسخهٔ انگلیسی README](README.en.md)

🧩 فایل تک‌تیکهٔ [`dashboard/worker.js`](dashboard/worker.js) برای آپلود در داشبورد

🎨 [پرامپت‌ساز بازی‌های تلگرامی](public/prompt-generator/index.html) — بعد از دیپلوی روی `https://<آدرس-ورکر>/prompt-generator/`

---

## 📄 مجوز

مجوز پروژه **MIT** است؛ [فایل مجوز](LICENSE) را ببین. فونت‌های Bricolage Grotesque، Space Grotesk، DM Mono و Vazirmatn با مجوز SIL OFL همراه پروژه هستند.

</div>

<div align="center">

**ساخته‌شده با ❤️ برای تلگرام و وب**

</div>
