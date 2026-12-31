<div align="center">

<img src="docs/readme-banner.svg" alt="MICRO ARCADE — ۵ بازی جمع‌وجور، ۰ سرور، ۱ ورکر" width="100%" />

<br />

<h3>۵ بازیِ تک‌انگشتی که داخل تلگرام زندگی می‌کنند — بدون سرور، بدون VPS، بدون دردسر.</h3>

<p>
  ربات تلگرام و هر پنج بازی، هر دو روی <b>یک Cloudflare Worker</b> اجرا می‌شوند؛<br />
  نه سروری برای بیدار نگه‌داشتن داری، نه توکن رباتت هرگز پایش به مرورگر باز می‌شود.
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
  <a href="#deploy">🚀 نصب بدون ترمینال</a> ·
  <a href="#admin">🛠 پنل ادمین</a> ·
  <a href="#prompt-studio">🎨 پرامپت‌ساز</a> ·
  <a href="#architecture">🧠 معماری</a>
</p>

<br />

<img src="docs/screenshots/hub-persian.png" alt="صفحهٔ اصلی میکرو آرکید به زبان فارسی" width="100%" />

</div>

<br />

<div dir="rtl">

## ✨ چرا میکرو آرکید؟

<table>
  <tr>
    <td width="50%" valign="top">
      <b>🎮 پنج بازی، پنج سبکِ کاملاً متفاوت</b><br />
      تایمینگ، فیزیک، ریتم، رفلکس و دقت — همه طراحی‌شده برای بازیِ یک‌دستی در مترو، صف نانوایی یا وسط جلسه‌های کسل‌کننده.
    </td>
    <td width="50%" valign="top">
      <b>🤖 ربات و بازی توی یک فایل</b><br />
      یک Worker هم مینی‌اپ را سرو می‌کند و هم ربات تلگرام را (<code>/start</code>، <code>/play</code>، <code>/help</code>) با دکمهٔ آمادهٔ <code>Play</code> می‌چرخاند.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>🏆 جدول امتیازِ واقعی و ضدتقلب</b><br />
      هر دور بازی با توکن یک‌بارمصرف <code>HMAC-SHA256</code> امضا می‌شود و امتیازها در <code>Cloudflare D1</code> (روزانه + همه زمان‌ها) ثبت می‌شوند.
    </td>
    <td width="50%" valign="top">
      <b>⚡ کل پروژه فقط ~۰٫۷ مگابایت</b><br />
      صفر فایل عکس و صوتی! گرافیک زنده روی <code>Canvas 2D</code> و <code>SVG</code> کشیده می‌شود و موسیقی و افکت‌ها همان لحظه با <code>WebAudio</code> نواخته می‌شوند.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>🛠 پنل ادمین دکمه‌ای + عضویت اجباری</b><br />
      بدون نوشتن حتی یک دستور متنی، از داخل خود ربات عضویت اجباری کانال را روشن/خاموش کن؛ هم داخل چت ربات و هم داخل مینی‌اپ عمل می‌کند.
    </td>
    <td width="50%" valign="top">
      <b>🌍 دوزبانه + قابل اجرا در مرورگر</b><br />
      رابط فارسیِ راست‌به‌چپِ تمیز و انگلیسیِ روان. بیرون از تلگرام هم لینک را باز کنی، هر پنج بازی بی‌دردسر اجرا می‌شوند.
    </td>
  </tr>
</table>

---

<a id="games"></a>

## 🕹️ پنج بازی، پنج حال‌وهوا

> [!NOTE]
> **چالش روزانهٔ عادلانه:** هر روز نیمه‌شب `UTC` سیدِ تازه‌ای برای هر ۵ بازی ساخته می‌شود — یعنی امروز تو دقیقاً همان منقل، همان شهر و همان غاری را بازی می‌کنی که بقیهٔ دنیا بازی می‌کنند.

| # | بازی | سبک | کنترل | داستان از چه قراره؟ |
| :-: | :--- | :---: | :---: | :--- |
| **۰۱** | **کباب‌چی** `Kabob Rush` | تایمینگ | لمس · `1 2 3` · `Space` | سه سیخ و یک منقلِ بی‌رحم! درست وسط ناحیهٔ سبز برگردان؛ هر دو طرف طلایی = **بوسهٔ سرآشپز** (بسوزانی قلب می‌پرد) |
| **۰۲** | **گردباد کوچک** `Tiny Tornado` | فیزیک و رشد | کشیدن · `WASD` / جهت | با یک برگ شروع کن، مؤدبانه بچرخ و هر چیزی کوچک‌تر از خودت است ببلع؛ قبل از ۵۰ ثانیه **چرخ‌فلک** را هم قورت بده! |
| **۰۳** | **سوموی جیبی** `Pocket Sumo` | ریتم و رفلکس | لمس · `Space` / `Enter` | حلقهٔ طلایی روی ضرب بسته می‌شود — لحظهٔ طلایی بزن تا با هُل قدرتیِ **دوکوی** حریف را از تشک بیندازی بیرون |
| **۰۴** | **خفاش پژواک** `Echo Bat` | رفلکس و حافظه | نگه‌داشتن · `Space` / لمس | غار مطلقاً تاریک است؛ جیغ بزن! هر بال‌زدن یک موج سونار می‌فرستد که دیوارها و کرم‌های شب‌تاب را لحظه‌ای روشن می‌کند |
| **۰۵** | **آرایشگاه پشمی** `Woolly Barber` | دقت و آرامش | کشیدن · `Space` / `Enter` | گوسفند آمده اصلاح کند، شاهکار تحویلش بده! پشم‌های بیرون خط‌چین را بچین و زودتر `DONE` را بزن تا پاداش زمان بگیری |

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
  <summary><b>📱 نمای موبایل و جدول امتیازها را هم ببین (کلیک کن)</b></summary>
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

> [!TIP]
> **می‌خواهی بازیِ اختصاصیِ خودت را بسازی؟**
> صفحهٔ [پرامپت‌ساز رؤیایی](public/prompt-generator/index.html) ایده، ژانر، حال‌وهوا، کنترل‌ها و خط‌قرمزهای تو را می‌گیرد و یک پرامپت مهندسی‌شده و آماده تحویلت می‌دهد. آن را به هر هوش مصنوعی بده تا بازی‌ات را در قالب **فقط یک فایل `worker.js`** برای Cloudflare Workers بسازد — بدون `npm`، بدون بیلد، بدون فایل اضافه!
>
> بعد از دیپلوی Worker، همین استودیو روی آدرس `https://<آدرس-ورکر>/prompt-generator/` هم در دسترس است.

---

<a id="deploy"></a>

## 🚀 راه‌اندازی در ۳ دقیقه (فقط با موس!)

نه به ترمینال نیاز داری، نه به نصب Node و نه به سرور. کل پروژه در **یک فایل آماده** جمع شده است:

</div>

<div align="center">

[![دانلود مستقیم dashboard/worker.js](https://img.shields.io/badge/%E2%AC%87%EF%B8%8F_%D8%AF%D8%A7%D9%86%D9%84%D9%88%D8%AF_%D9%85%D8%B3%D8%AA%D9%82%DB%8C%D9%85-dashboard%2Fworker.js-F38020?style=for-the-badge)](https://raw.githubusercontent.com/Cynetx/micro-arcade/main/dashboard/worker.js)
[![مشاهده کد در گیت‌هاب](https://img.shields.io/badge/%F0%9F%93%84_%D9%85%D8%B4%D8%A7%D9%87%D8%AF%D9%87_%D9%81%D8%A7%DB%8C%D9%84-GitHub-171512?style=for-the-badge)](https://github.com/Cynetx/micro-arcade/blob/main/dashboard/worker.js)

</div>

<div dir="rtl">

> [!IMPORTANT]
> فقط همین فایل [`dashboard/worker.js`](https://github.com/Cynetx/micro-arcade/blob/main/dashboard/worker.js) را در داشبورد Cloudflare بگذار (هم ربات را دارد، هم کل ۵ بازی را). فایل‌های zip یا `worker/index.ts` برای آپلود دستی در داشبورد مناسب نیستند؛ `worker/index.ts` فقط سورسِ Wrangler است.

### فاز ۱ — بالا آوردن بازی روی Cloudflare

**گام ۱ · ساخت Worker:** در داشبورد Cloudflare به مسیر `Workers & Pages → Create → Create Worker` برو، نامش را مثلاً `micro-arcade` بگذار و `Deploy` را بزن.

**گام ۲ · جایگزینی کد:** وارد `Edit code` شو و در پنل `Explorer` فایل پیش‌فرض `worker.js` را حذف کن. حالا یکی از این دو راه را برو و در پایان `Deploy` را بزن:

**راه اول (آپلود):** روی `Upload` بزن و فایل دانلودشدهٔ `dashboard/worker.js` را انتخاب کن (مطمئن شو اسمش `worker.js` است).

**راه دوم (کپی/پیست):** لینک [دانلود مستقیم](https://raw.githubusercontent.com/Cynetx/micro-arcade/main/dashboard/worker.js) را باز کن، همه را کپی کن و داخل ادیتور `worker.js` در Cloudflare بچسبان.

### فاز ۲ — فعال‌سازی جدول امتیاز (D1) و امنیت

**گام ۳ · ساخت دیتابیس:** از مسیر `Storage & Databases → D1 SQL Database` یک دیتابیس با نام `micro-arcade-db` بساز. جدول‌ها در اولین اجرا خودکار ساخته می‌شوند.

**گام ۴ · اتصال به Worker:** در Worker به مسیر `Settings → Bindings → Add → D1 database` برو، نام متغیر را دقیقاً `DB` و دیتابیس را `micro-arcade-db` انتخاب کن و `Save/Deploy` را بزن.

**گام ۵ · رمز امضای امتیاز:** در `Settings → Variables and Secrets` یک Secret با نام `ARCADE_SECRET` و یک عبارت دلخواه بساز (توصیه می‌شود). بعد از این گام، نشانگر بالای بازی سبز می‌شود و `D1 فعال` را نشان می‌دهد.

### فاز ۳ — وصل کردن ربات تلگرام

**گام ۶ · ساخت ربات:** در [@BotFather](https://t.me/BotFather) دستور `/newbot` را بزن و توکن ربات را کپی کن (شبیه `123456789:AAH...`).

**گام ۷ · ثبت توکن در Worker:** در `Settings → Variables and Secrets → Add → Secret` یک Secret با نام `TELEGRAM_BOT_TOKEN` بساز، توکن را داخلش بگذار و `Save/Deploy` را بزن.

**گام ۸ · یک کلیک برای فعال‌سازی:** این آدرس را یک بار در مرورگر باز کن:

</div>

<div dir="ltr" align="left">

```text
https://<your-worker>.workers.dev/api/telegram/setup
```

</div>

<div dir="rtl">

Worker خودش توکن را تست می‌کند، Webhook را روی `/api/telegram/webhook` می‌بندد، دکمهٔ `Play` را در منوی ربات می‌گذارد و دستورهای `/play` و `/help` را ثبت می‌کند.

**گام ۹ · تمام! برو بازی کن:** در چت ربات `/start` یا `/play` بفرست یا دکمهٔ `Play` را بزن؛ ربات به زبان تلگرامت جواب می‌دهد و آرکید باز می‌شود. *(اگر بخواهی مینی‌اپ را دستی ثبت کنی، در BotFather دستور `/newapp` را بزن و آدرس Worker را بده.)*

> [!NOTE]
> توکن ربات هرگز به مرورگر ارسال نمی‌شود و امن در Secretهای Worker می‌ماند. بدون توکن هم ۵ بازی در مرورگر کار می‌کنند. هر وقت ربات را عوض کردی، توکن جدید را بگذار و دوباره آدرس `/api/telegram/setup` را باز کن.

📖 راهنمای کاملِ قدم‌به‌قدم به همراه عیب‌یابی و معرفی همهٔ دکمه‌های کلادفلر: **[DEPLOY_DASHBOARD_FA.md](DEPLOY_DASHBOARD_FA.md)**

---

<a id="admin"></a>

## 🛠 پنل ادمین و عضویت اجباری

**۱) معرفی ادمین‌ها:** آیدی عددی تلگرامت را بگیر (مثلاً از `@userinfobot`) و در `Settings → Variables and Secrets` یک Secret یا Variable با نام `ADMIN_IDS` بساز. برای چند ادمین، آیدی‌ها را با کاما جدا کن: `111111111,222222222`.

**۲) باز کردن پنل:** در چت خصوصی ربات `/start` بفرست؛ دکمهٔ **«🛠 پنل ادمین»** فقط زیر پیام ادمین‌ها ظاهر می‌شود.

**۳) مدیریتِ تمام‌دکمه‌ای:** از داخل پنل می‌توانی وضعیت `D1` و عضویت اجباری را ببینی، با **«📢 تنظیم کانال»** یوزرنیم (`@mychannel`) یا آیدی عددی (`-1001234567890`) بدهی، برای کانال خصوصی با **«🔗 تنظیم لینک عضویت»** لینک دعوت (`https://t.me/+invite`) ثبت کنی و با یک کلیک عضویت اجباری را فعال یا غیرفعال کنی.

**چطور کار می‌کند؟** وقتی فعال باشد، کاربر غیرعضو هم در چت ربات پیام قفل عضویت را می‌بیند و هم اگر مستقیم مینی‌اپ را باز کند صفحهٔ «برای بازی اول عضو کانال شو» جلویش باز می‌شود تا وقتی عضو شود. ادمین‌ها معاف‌اند. برای بررسی عضویت، **ربات باید ادمین کانال باشد** و **D1 به Worker وصل باشد** تا تنظیمات در جدول `settings` ذخیره شوند.

> [!TIP]
> بعد از آپدیت Worker، یک بار `/api/telegram/setup` را باز کن تا دکمه‌های اینلاین (`callback_query`) فعال شوند؛ از این نسخه به بعد با ارسال `/start` یا هر پیام ادمین، وبهوک به‌صورت خودکار هم تازه‌سازی می‌شود.

### خلاصهٔ متغیرها و Secretهای Worker

| نام متغیر / Binding | نوع | ضروری؟ | توضیح |
| :--- | :---: | :---: | :--- |
| `DB` | D1 Binding | پیشنهادی | دیتابیس `micro-arcade-db` برای لیدربورد و ذخیرهٔ تنظیمات پنل ادمین |
| `ARCADE_SECRET` | Secret | پیشنهادی | کلید امضای `HMAC-SHA256` برای توکن‌های یک‌بارمصرف بازی |
| `TELEGRAM_BOT_TOKEN` | Secret | برای ربات | توکن ربات از `@BotFather` (در مرورگر هیچ‌وقت لو نمی‌رود) |
| `ADMIN_IDS` | Secret / Var | اختیاری | آیدی عددی ادمین‌ها با کاما (مثلاً `111111111,222222222`) |
| `FORCE_JOIN_ENABLED` / `CHANNEL` / `URL` | Var | اختیاری | مقادیر پیش‌فرض عضویت اجباری (تنظیمات پنل ادمین اولویت دارد) |

---

<a id="architecture"></a>

## 🧠 زیر کاپوت چه خبر است؟

</div>

```mermaid
flowchart LR
    U["📱 Telegram / 🌐 Browser"] -->|"Static UI + /api/*"| W["⚡ 1 Cloudflare Worker"]
    W -->|"Canvas 2D + WebAudio"| A["📦 Edge Assets (~0.7 MB)"]
    W -->|"HMAC-SHA256 + Bot Webhook"| T["🤖 Telegram Bot API"]
    W -->|"Daily & All-Time + Settings"| D[("🗄️ Cloudflare D1")]
```

<div dir="rtl">

**بدون سرور و بدون خواب:** کل بازی از لبهٔ Cloudflare سرو می‌شود و در صورت قطع شدن Worker، نسخهٔ محلی بدون توقف ادامه می‌دهد و امتیازها را در مرورگر نگه می‌دارد.

<details>
  <summary><b>💻 اجرای محلی، تست‌ها و دیپلوی با ترمینال (برای توسعه‌دهندگان)</b></summary>
  <br />

نیازمندی: `Node.js 20+` و `npm`.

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

بعد از دیپلوی، یک بار آدرس `/api/telegram/setup` را روی دامنهٔ Worker باز کن تا ربات بیدار شود.

</details>

---

## 📚 مستندات و لینک‌های مفید

<table>
  <tr>
    <td align="center" width="20%"><a href="DEPLOY_DASHBOARD_FA.md"><b>📖 راهنمای دیپلوی</b><br /><sub>قدم‌به‌قدم بدون کد</sub></a></td>
    <td align="center" width="20%"><a href="VIDEO_KIT.md"><b>🎬 کیت ویدیو</b><br /><sub>سناریو و تامبنیل</sub></a></td>
    <td align="center" width="20%"><a href="dashboard/worker.js"><b>🧩 فایل ورکر</b><br /><sub>نسخهٔ تک‌فایلی</sub></a></td>
    <td align="center" width="20%"><a href="public/prompt-generator/index.html"><b>🎨 پرامپت‌ساز</b><br /><sub>بازی خودت را بساز</sub></a></td>
    <td align="center" width="20%"><a href="README.en.md"><b>🇬🇧 English</b><br /><sub>نسخهٔ انگلیسی</sub></a></td>
  </tr>
</table>

---

## 📄 مجوز

کد پروژه تحت مجوز **MIT** منتشر شده است — [LICENSE](LICENSE) را ببین. فونت‌های `Bricolage Grotesque`، `Space Grotesk`، `DM Mono` و `Vazirmatn` با مجوز `SIL OFL` همراه پروژه هستند.

</div>

<br />

<div align="center">

**سکه لازم نیست — اگر خوشت آمد یک ⭐ بینداز و برو کباب‌ها را بچرخان!**

<sub>ساخته‌شده با ❤️ برای تلگرام و وب · MICRO ARCADE</sub>

</div>
