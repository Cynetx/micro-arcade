<div align="center">

<img src="docs/readme-banner.svg" alt="MICRO ARCADE — ۵ بازی جمع‌وجور، ۰ سرور، ۱ ورکر" width="100%" />

<br />

<h3>۵ تا بازیِ تک‌انگشتی که مستقیم توی تلگرام اجرا می‌شن — بدون سرور، بدون VPS، بدون دردسر.</h3>

<p>
  هم ربات تلگرام، هم هر ۵ تا بازی، همه‌شون روی <b>یه دونه Cloudflare Worker</b> می‌چرخن.<br />
  نه سروری داری که نصفه‌شب بخوابه، نه توکن رباتت هیچ‌وقت پایش به مرورگر باز می‌شه.
</p>

<p>
  <a href="https://core.telegram.org/bots/webapps"><img src="https://img.shields.io/badge/Telegram-Mini%20App-26A5E4?style=for-the-badge&logo=telegram&logoColor=white" alt="Telegram Mini App" /></a>
  <a href="https://workers.cloudflare.com/"><img src="https://img.shields.io/badge/Cloudflare-1%20Worker-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare Workers" /></a>
  <a href="https://developers.cloudflare.com/d1/"><img src="https://img.shields.io/badge/Cloudflare-D1%20SQLite-171512?style=for-the-badge&logo=sqlite&logoColor=F4C95D" alt="Cloudflare D1" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-2F7D62?style=for-the-badge" alt="MIT License" /></a>
  <a href="README.en.md"><img src="https://img.shields.io/badge/UI-FA%20%7C%20EN-E95736?style=for-the-badge" alt="Bilingual UI" /></a>
</p>

<p>
  <b>🇮🇷 فارسی</b> · <a href="README.en.md">🇬🇧 English</a>
</p>

<p>
  <a href="#games">🕹️ بازی‌ها</a> ·
  <a href="#deploy">🚀 راه‌اندازی در ۳ دقیقه</a> ·
  <a href="#admin">🛠 پنل ادمین</a> ·
  <a href="#prompt-studio">🎨 پرامپت‌ساز</a> ·
  <a href="#architecture">🧠 زیر کاپوت</a>
</p>

<br />

<img src="docs/screenshots/hub-persian.png" alt="صفحهٔ اصلی میکرو آرکید به زبان فارسی" width="100%" />

</div>

<br />

<div dir="rtl">

## ✨ ماجرای میکرو آرکید چیه؟

<table>
  <tr>
    <td width="50%" valign="top">
      <b>🎮 ۵ تا بازی، ۵ تا حال‌وهوای جدا</b><br />
      تایمینگ، فیزیک، ریتم، رفلکس و دقت — همه‌شون جوری ساخته شدن که با یه انگشت تو مترو، تو صف، یا وسط جلسه‌های کش‌دار بازی کنی.
    </td>
    <td width="50%" valign="top">
      <b>🤖 ربات و بازی توی یه فایل</b><br />
      همون یه Worker هم مینی‌اپ رو باز می‌کنه، هم جواب <code>/start</code> و <code>/play</code> و <code>/help</code> رو می‌ده و دکمهٔ آمادهٔ <code>Play</code> می‌فرسته.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>🏆 جدول امتیاز واقعی (بدون تقلب)</b><br />
      هر دست بازی یه توکن یک‌بارمصرف <code>HMAC-SHA256</code> می‌گیره و امتیازت توی <code>Cloudflare D1</code> ثبت می‌شه (هم جدول امروز، هم کل تاریخ).
    </td>
    <td width="50%" valign="top">
      <b>⚡ کل پروژه فقط ~۷۰۰ کیلوبایت!</b><br />
      حتی یه دونه عکس یا فایل صوتی نداره! گرافیک همون لحظه با <code>Canvas 2D</code> و <code>SVG</code> کشیده می‌شه و موزیک و صداها رو هم <code>WebAudio</code> زنده می‌زنه.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>🛠 پنل ادمینِ تمام‌دکمه‌ای</b><br />
      لازم نیست هیچ دستوری حفظ کنی؛ از داخل خود ربات با دکمه عضویت اجباری کانال رو روشن و خاموش کن — هم تو چت ربات قفل می‌شه هم تو مینی‌اپ.
    </td>
    <td width="50%" valign="top">
      <b>🌍 دوزبانه + بیرون تلگرام هم می‌شه بازی کرد</b><br />
      رابط فارسی راست‌به‌چپِ تمیز و انگلیسی روان. لینک رو توی مرورگر معمولی هم باز کنی، هر ۵ بازی بی‌دردسر اجرا می‌شن.
    </td>
  </tr>
</table>

---

<a id="games"></a>

## 🕹️ پنج بازی، پنج حال‌وهوا

> 🎯 **چالش روزانهٔ عادلانه:** هر شب نیمه‌شب `UTC` سیدِ بازی‌ها عوض می‌شه — یعنی امروز تو دقیقاً همون منقل، همون شهر، همون غار و همون گوسفندهایی رو بازی می‌کنی که بقیهٔ دنیا دارن بازی می‌کنن.

| # | بازی | سبک | کنترل | داستانش چیه؟ |
| :-: | :--- | :---: | :---: | :--- |
| **۰۱** | **کباب‌چی** `Kabob Rush` | تایمینگ | لمس · `1 2 3` · `Space` | سه تا سیخ، یه منقل داغ و یه لحظهٔ سبزِ خیلی باریک. به‌موقع برگردون؛ دو طرفش طلایی شه **بوسهٔ سرآشپز** می‌گیری، بسوزونی یه قلب می‌پره! |
| **۰۲** | **گردباد کوچک** `Tiny Tornado` | فیزیک و رشد | کشیدن · `WASD` / جهت | یه گردباد کوچولو و مؤدب با اشتهای فضایی! از یه برگ شروع کن، بزرگ شو و قبل از تموم شدن ۵۰ ثانیه **چرخ‌فلک** رو هم ببر بالا. |
| **۰۳** | **سوموی جیبی** `Pocket Sumo` | ریتم و رفلکس | لمس · `Space` / `Enter` | یه حلقهٔ طلایی روی ریتم جمع می‌شه — درست سرِ ضرب بزن که با یه هُلِ **دوکوی** حریف رو از تشک پرت کنی بیرون. |
| **۰۴** | **خفاش پژواک** `Echo Bat` | رفلکس و حافظه | نگه‌داشتن · `Space` / لمس | غار تاریکِ تاریکه؛ جیغ بزن! هر بار بال می‌زنی یه موج سونار می‌فرسته که دیوارها و کرم‌های شب‌تاب رو یه لحظه روشن می‌کنه. |
| **۰۵** | **آرایشگاه پشمی** `Woolly Barber` | دقت و آرامش | کشیدن · `Space` / `Enter` | گوسفنده اومده یه اصلاح ساده کنه، تو شاهکار تحویلش بده! پشم‌های بیرون خط‌چین رو بزن و زودتر `DONE` رو بزن تا جایزهٔ سرعت بگیری. |

</div>

<div align="center">
  <img src="docs/screenshots/game-kabob.png" width="19%" alt="کباب‌چی — Kabob Rush" />
  <img src="docs/screenshots/game-tornado.png" width="19%" alt="گردباد کوچک — Tiny Tornado" />
  <img src="docs/screenshots/game-sumo.png" width="19%" alt="سوموی جیبی — Pocket Sumo" />
  <img src="docs/screenshots/game-echo.png" width="19%" alt="خفاش پژواک — Echo Bat" />
  <img src="docs/screenshots/game-woolly-trim.png" width="19%" alt="آرایشگاه پشمی — Woolly Barber" />
</div>

<div dir="rtl">

<details>
  <summary><b>📱 نمای موبایل و جدول امتیازها (بزن باز شه)</b></summary>
  <br />
  <div align="center">
    <img src="docs/screenshots/mobile-sumo.png" width="23%" alt="سوموی جیبی در موبایل" />
    <img src="docs/screenshots/mobile-echo.png" width="23%" alt="خفاش پژواک در موبایل" />
    <img src="docs/screenshots/mobile-woolly.png" width="23%" alt="آرایشگاه پشمی در موبایل" />
    <img src="docs/screenshots/mobile-result.png" width="23%" alt="جدول امتیاز آنلاین در موبایل" />
  </div>
</details>

---

<a id="prompt-studio"></a>

## 🎨 پرامپت‌ساز بازی (Dream Prompt Studio)

> 💡 **دوست داری بازیِ خودت رو بسازی؟**
> توی صفحهٔ [پرامپت‌ساز بازی](public/prompt-generator/index.html) ایده، سبک، حال‌وهوا، کنترل‌ها و خط‌قرمزهایی که دوست نداری رو انتخاب می‌کنی و یه پرامپتِ آماده و تمیز تحویل می‌گیری. همونو بده به هر هوش مصنوعی تا بازی‌ت رو توی **فقط یه فایل `worker.js`** برای Cloudflare Workers بسازه — نه `npm` می‌خواد، نه بیلد، نه فایل اضافه.
>
> بعد از دیپلوی، همین استودیو روی این آدرسِ ورکر خودت هم باز می‌شه:
> `https://your-worker.workers.dev/prompt-generator/`

---

<a id="deploy"></a>

## 🚀 راه‌اندازی در ۳ دقیقه (فقط با موس!)

نه ترمینال می‌خواد، نه نصب Node، نه سرور. کل بازی و ربات توی **همین یه فایل آماده** جمع شده:

</div>

<div align="center">

[![Download dashboard/worker.js](https://img.shields.io/badge/DOWNLOAD-dashboard%2Fworker.js-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://raw.githubusercontent.com/Cynetx/micro-arcade/main/dashboard/worker.js)
[![View on GitHub](https://img.shields.io/badge/VIEW_CODE-GitHub-171512?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Cynetx/micro-arcade/blob/main/dashboard/worker.js)

</div>

<div dir="rtl">

> ⚠️ **یه نکتهٔ مهم قبل از شروع:** توی داشبورد Cloudflare فقط همین فایل [`dashboard/worker.js`](https://github.com/Cynetx/micro-arcade/blob/main/dashboard/worker.js) رو بذار (هم ربات توشه، هم هر ۵ تا بازی). فایل zip ریپو یا `worker/index.ts` به درد آپلود دستی نمی‌خورن؛ `worker/index.ts` فقط سورسِ Wrangler هست.

### فاز ۱ — بالا آوردن بازی روی Cloudflare

**گام ۱ · ساخت Worker:** تو داشبورد Cloudflare برو مسیر `Workers & Pages → Create → Create Worker`، یه اسم مثل `micro-arcade` بذار و `Deploy` رو بزن.

**گام ۲ · گذاشتن فایل بازی:** برو توی `Edit code` و از منوی `Explorer` فایل پیش‌فرض `worker.js` رو پاک کن. حالا یکی از این دو راه رو برو و آخرش `Deploy` رو بزن:

**راه اول (آپلود):** روی `Upload` بزن و فایل دانلودشدهٔ `dashboard/worker.js` رو انتخاب کن (فقط حواست باشه اسمش `worker.js` باشه).

**راه دوم (کپی و پیست):** لینک [دانلود مستقیم](https://raw.githubusercontent.com/Cynetx/micro-arcade/main/dashboard/worker.js) رو باز کن، کل کد رو کپی کن و توی ادیتور `worker.js` کلادفلر پیست کن.

### فاز ۲ — وصل کردن جدول امتیاز (D1)

**گام ۳ · ساخت دیتابیس:** از مسیر `Storage & Databases → D1 SQL Database` یه دیتابیس به اسم `micro-arcade-db` بساز. جدول‌هاش اولین باری که بازی اجرا شه خودشون ساخته می‌شن.

**گام ۴ · وصل کردنش به Worker:** تو تنظیمات Worker برو مسیر `Settings → Bindings → Add → D1 database`، اسم متغیر رو دقیقاً `DB` بذار، `micro-arcade-db` رو انتخاب کن و `Save/Deploy` رو بزن.

**گام ۵ · رمز امضای امتیاز:** تو `Settings → Variables and Secrets` یه Secret به اسم `ARCADE_SECRET` با یه رمز دلخواه بساز (خیلی بهتره بذاری). بعد از این کار چراغ وضعیت بالای بازی سبز می‌شه و می‌نویسه `D1 فعال`.

### فاز ۳ — وصل کردن ربات تلگرام

**گام ۶ · ساخت ربات:** توی [@BotFather](https://t.me/BotFather) دستور `/newbot` رو بزن و توکن ربات رو کپی کن (یه چیز شبیه `123456789:AAH...`).

**گام ۷ · دادن توکن به Worker:** برو `Settings → Variables and Secrets → Add → Secret`، اسمش رو `TELEGRAM_BOT_TOKEN` بذار، توکن رو بچسبون و `Save/Deploy` رو بزن.

**گام ۸ · یه کلیک برای بیدار کردن ربات:** این آدرس رو فقط یه بار توی مرورگر باز کن:

</div>

<div dir="ltr" align="left">

```text
https://<your-worker>.workers.dev/api/telegram/setup
```

</div>

<div dir="rtl">

خودِ Worker توکن رو چک می‌کنه، وبهوک رو روی `/api/telegram/webhook` می‌بنده، دکمهٔ `Play` رو می‌ذاره کنار منوی چت و دستورهای `/play` و `/help` رو هم ثبت می‌کنه.

**گام ۹ · تمام! برو بازی کن:** تو چت ربات `/start` یا `/play` بفرست یا دکمهٔ `Play` رو بزن؛ ربات با زبان تلگرامت تحویلت می‌گیره و آرکید باز می‌شه. *(اگه دوست داشتی مینی‌اپ رو دستی ثبت کنی، تو BotFather دستور `/newapp` رو بزن و آدرس Worker رو بده.)*

> 🔒 **خیالت از توکن راحت باشه:** توکن ربات فقط تو Secretهای Worker می‌مونه و هیچ‌وقت سمت مرورگر نمی‌ره. بدون توکن هم هر ۵ تا بازی توی مرورگر کار می‌کنن. هر وقت خواستی ربات رو عوض کنی، توکن جدید رو بذار و یه بار دیگه `/api/telegram/setup` رو باز کن.

📖 راهنمای خیلی مفصل‌تر با تصویرسازیِ تک‌تک دکمه‌ها و رفع خطاها: **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)**

---

<a id="admin"></a>

## 🛠 پنل ادمین و عضویت اجباری کانال

**۱) معرفی ادمین‌ها:** آیدی عددی تلگرامت رو بگیر (مثلاً از `@userinfobot`) و تو `Settings → Variables and Secrets` یه Secret یا Variable به اسم `ADMIN_IDS` بساز. اگه چند تا ادمین دارید با کاما جدا کن: `111111111,222222222`.

**۲) باز کردن پنل:** تو چت خصوصی ربات `/start` بفرست؛ زیر پیام ربات یه دکمهٔ **«🛠 پنل ادمین»** می‌بینی که فقط برای ادمین‌ها نشون داده می‌شه.

**۳) مدیریتِ فقط با دکمه:** داخل پنل وضعیت `D1` و عضویت اجباری رو می‌بینی. با **«📢 تنظیم کانال»** یوزرنیم (`@mychannel`) یا آیدی عددی (`-1001234567890`) رو می‌فرستی؛ اگه کانالت خصوصیه، با **«🔗 تنظیم لینک عضویت»** لینک دعوت (`https://t.me/+invite`) رو می‌ذاری؛ هر وقت هم خواستی با یه کلیک روشن یا خاموشش می‌کنی.

**چطوری کار می‌کنه؟** وقتی روشن باشه، کسی که عضو کانال نیست نه تو چت ربات جواب عادی می‌گیره، نه اگه مستقیم مینی‌اپ رو باز کنه می‌تونه بازی کنه — تا وقتی عضو شه و دکمهٔ «عضو شدم» رو بزنه. ادمین‌ها معافن. فقط یادت باشه **ربات باید ادمین کانال باشه** و **D1 هم به Worker وصل باشه** که تنظیمات توی جدول `settings` ذخیره شه.

> 🔄 **بعد از آپدیت Worker:** یه بار آدرس `/api/telegram/setup` رو باز کن تا دکمه‌های اینلاین (`callback_query`) فعال شن. البته از این نسخه به بعد هر بار `/start` یا پیام ادمین بفرستی، وبهوک خودش خودکار تازه‌سازی می‌شه.

### خلاصهٔ متغیرها و Secretهای Worker

| اسم متغیر / Binding | نوع | لازمه؟ | به چه دردی می‌خوره؟ |
| :--- | :---: | :---: | :--- |
| `DB` | D1 Binding | پیشنهادی | دیتابیس `micro-arcade-db` برای جدول امتیازها و تنظیمات پنل ادمین |
| `ARCADE_SECRET` | Secret | پیشنهادی | کلید امضای `HMAC-SHA256` برای توکن‌های یک‌بارمصرف بازی |
| `TELEGRAM_BOT_TOKEN` | Secret | برای ربات | توکن ربات از `@BotFather` (هیچ‌وقت سمت مرورگر نمی‌ره) |
| `ADMIN_IDS` | Secret / Var | اختیاری | آیدی عددی ادمین‌ها با کاما (مثلاً `111111111,222222222`) |
| `FORCE_JOIN_ENABLED` / `CHANNEL` / `URL` | Var | اختیاری | مقادیر پیش‌فرض عضویت اجباری (تنظیمات پنل ادمین اولویت داره) |

---

<a id="architecture"></a>

## 🧠 زیر کاپوت چه خبره؟

</div>

```mermaid
flowchart LR
    U["📱 Telegram / 🌐 Browser"] -->|"Static UI + /api/*"| W["⚡ 1 Cloudflare Worker"]
    W -->|"Canvas 2D + WebAudio"| A["📦 Edge Assets (~0.7 MB)"]
    W -->|"HMAC-SHA256 + Bot Webhook"| T["🤖 Telegram Bot API"]
    W -->|"Daily & All-Time + Settings"| D[("🗄️ Cloudflare D1")]
```

<div dir="rtl">

همه‌چیز از روی لبهٔ Cloudflare اجرا می‌شه و هیچ سرور همیشه‌روشنی در کار نیست. حتی اگه Worker هم در دسترس نباشه، بازی‌ها از کار نمی‌افتن و با نسخهٔ محلی و ذخیره روی مرورگر ادامه می‌دن.

<details>
  <summary><b>💻 اجرای محلی، تست‌ها و دیپلوی با ترمینال (برای دولوپرها)</b></summary>
  <br />

فقط `Node.js 20+` و `npm` لازم داری:

<div dir="ltr" align="left">

```bash
# Local preview (static build on http://localhost:4173)
npm install
npm run build
npm run preview

# Local Worker + D1 development
npm run db:migrate:local
npm run worker:dev

# Typecheck, Playwright E2E smoke tests, and live Worker API tests
npm run typecheck
npm test
npm run test:worker

# Build both dist/ and the single-file dashboard/worker.js
npm run build:all
```

```bash
# Deploy with Wrangler CLI
npx wrangler login
npx wrangler d1 create micro-arcade-db   # paste database_id into wrangler.jsonc
npm run build
npm run db:migrate:remote
npx wrangler secret put ARCADE_SECRET
npx wrangler secret put TELEGRAM_BOT_TOKEN
npm run worker:deploy
```

</div>

بعد از دیپلوی، یه بار آدرس `/api/telegram/setup` رو روی دامنهٔ Worker باز کن تا ربات بیدار شه.

</details>

---

## 📚 لینک‌های به‌دردبخور

<table>
  <tr>
    <td align="center" width="20%"><a href="DEPLOY_DASHBOARD_FA.md"><b>📖 راهنمای دیپلوی</b><br /><sub>قدم‌به‌قدم بدون کد</sub></a></td>
    <td align="center" width="20%"><a href="VIDEO_KIT.md"><b>🎬 کیت ویدیو</b><br /><sub>سناریو و تامبنیل</sub></a></td>
    <td align="center" width="20%"><a href="dashboard/worker.js"><b>🧩 فایل ورکر</b><br /><sub>نسخهٔ تک‌فایلی</sub></a></td>
    <td align="center" width="20%"><a href="public/prompt-generator/index.html"><b>🎨 پرامپت‌ساز</b><br /><sub>بازی خودت رو بساز</sub></a></td>
    <td align="center" width="20%"><a href="README.en.md"><b>🇬🇧 English</b><br /><sub>نسخهٔ انگلیسی</sub></a></td>
  </tr>
</table>

---

## 📄 مجوز

پروژه تحت مجوز **MIT** منتشر شده — فایل [LICENSE](LICENSE) رو ببین. فونت‌های `Bricolage Grotesque`، `Space Grotesk`، `DM Mono` و `Vazirmatn` هم با مجوز `SIL OFL` همراه پروژه هستن.

</div>

<br />

<div align="center">

**سکه نمی‌خواد — اگه حال کردی یه ⭐ بزن، بعدش برو ببین کباب‌ها نسوخته باشن!**

<sub>ساخته‌شده با ❤️ برای تلگرام و وب · MICRO ARCADE</sub>

</div>
