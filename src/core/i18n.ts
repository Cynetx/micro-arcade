export type Lang = 'en' | 'fa';

const STRINGS: Record<string, [string, string]> = {
  'hub.kicker': ['TELEGRAM MINI APPS · NO SERVERS · NO SLEEP', 'مینی‌اپ‌های تلگرام · بدون سرور · بدون خواب'],
  'hub.hero1': ['5 tiny games.', '۵ بازی کوچک.'],
  'hub.hero2': ['0 servers.', '۰ سرور.'],
  'hub.hero3': ['1 Worker.', '۱ ورکر.'],
  'hub.heroSub': [
    'Five one-thumb arcades that live inside Telegram. No VPS, no cold starts to babysit, no backend to feed — just static files, one Cloudflare Worker and a very busy database.',
    'پنج بازی تک‌انگشتی که داخل تلگرام زندگی می‌کنند. نه VPS، نه سروری که باید بیدارش نگه داری، نه بک‌اندی که غذا بخواهد — فقط فایل‌های استاتیک، یک ورکر کلادفلر و یک دیتابیس خیلی پرکار.',
  ],
  'hub.playRandom': ['Surprise me', 'یکی‌شان را برو!'],
  'hub.howItWorks': ['How it works', 'چطور کار می‌کند؟'],
  'hub.best': ['Best', 'رکورد'],
  'hub.new': ['NEW', 'جدید'],
  'hub.play': ['Play', 'بازی'],
  'hub.daily': ['Daily challenge', 'چالش روزانه'],
  'hub.offline': ['Static preview · Worker not connected', 'پیش‌نمایش استاتیک · ورکر وصل نیست'],
  'hub.checking': ['Pinging Worker…', 'در حال تست ورکر…'],
  'hub.onlineD1': ['Worker online · {ms} ms · D1 live', 'ورکر آنلاین · {ms} میلی‌ثانیه · D1 فعال'],
  'hub.onlineNoD1': ['Worker online · {ms} ms · D1 not bound', 'ورکر آنلاین · {ms} میلی‌ثانیه · D1 وصل نیست'],
  'hub.ticker': [
    'NEW DAILY SEEDS AT MIDNIGHT UTC  ·  FIVE GAMES  ·  ONE WORKER  ·  ZERO SERVERS  ·  GLOBAL LEADERBOARDS  ·  PLAYS INSIDE TELEGRAM  ·  ',
    'هر روز نیمه‌شب UTC چالش تازه  ·  پنج بازی  ·  یک ورکر  ·  صفر سرور  ·  جدول جهانی  ·  داخل تلگرام اجرا می‌شود  ·  ',
  ],
  'hub.underKicker': ['UNDER THE HOOD', 'زیر کاپوت'],
  'hub.underTitle': ['One Worker. Five games. Zero servers.', 'یک ورکر. پنج بازی. صفر سرور.'],
  'hub.underText': [
    'Every tap is a tiny serverless transaction: Cloudflare serves the game, signs a run, verifies the score and drops it into D1 for the world to beat.',
    'هر ضربه یک تراکنش کوچک سرورلس است: کلادفلر بازی را سرو می‌کند، دور را امضا می‌کند، امتیاز را تأیید می‌کند و در D1 می‌گذارد تا بقیه دنیا ببینند و بزنند.',
  ],
  'hub.peek': ['Peek under the hood', 'زیر کاپوت را ببین'],
  'hub.footer': [
    'MICRO ARCADE · Built with Cloudflare Workers, D1 & Static Assets · Telegram Mini Apps SDK',
    'میکرو آرکید · ساخته‌شده با کلادفلر ورکرز، D1 و استاتیک asset · با Telegram Mini Apps SDK',
  ],
  'hub.soundOn': ['Sound on', 'صدا روشن'],
  'hub.soundOff': ['Sound off', 'صدا خاموش'],
  'hub.langLabel': ['فارسی', 'English'],
  'hub.soundAria': ['Toggle sound', 'روشن یا خاموش کردن صدا'],
  'hub.langAria': ['Switch language', 'تغییر زبان'],
  'hub.seoTitle': ['MICRO ARCADE — 5 tiny Telegram games, 0 servers, 1 Worker', 'میکرو آرکید — ۵ بازی کوچک تلگرامی، ۰ سرور، ۱ ورکر'],
  'modal.kicker': ['SERVERLESS, BUT MAKE IT FUN', 'سرورلس، ولی این‌بار بامزه'],
  'modal.title': ['Zero servers. Maximum play.', 'صفر سرور. حداکثر بازی.'],
  'modal.sub': [
    'Every game runs as static files at Cloudflare’s edge. One small Worker handles what actually needs a brain: daily seeds, signed runs and the global leaderboard.',
    'هر بازی به‌صورت فایل استاتیک روی لبه کلادفلر اجرا می‌شود. یک ورکر کوچک کارهایی را انجام می‌دهد که واقعاً مغز می‌خواهند: چالش روزانه، امضای دور و جدول امتیاز جهانی.',
  ],
  'modal.s1t': ['1 · Games at the edge', '۱ · بازی‌ها روی لبه'],
  'modal.s1d': [
    'Vite builds one tiny static bundle. Workers Static Assets serves it from 300+ cities with zero cold starts.',
    'وی‌ایت یک بسته استاتیک کوچک می‌سازد. استاتیک asset ورکرز آن را از بیش از ۳۰۰ شهر بدون کولد استارت سرو می‌کند.',
  ],
  'modal.s2t': ['2 · Runs are signed, not trusted', '۲ · دورها امضا می‌شوند، نه اینکه اعتماد شوند'],
  'modal.s2d': [
    'POST /api/run/start creates a one-time HMAC token. Scores are only accepted with a fresh, valid token — and every token can be used once.',
    'درخواست /api/run/start یک توکن یک‌بارمصرف HMAC می‌سازد. امتیاز فقط با توکن تازه و معتبر پذیرفته می‌شود و هر توکن فقط یک بار خرج می‌شود.',
  ],
  'modal.s3t': ['3 · D1 remembers everything', '۳ · D1 همه‌چیز را یادش می‌ماند'],
  'modal.s3d': [
    'POST /api/score verifies and writes to Cloudflare D1. GET /api/leaderboard returns today’s top players and the all-time hall of fame.',
    'درخواست /api/score امتیاز را بررسی و در D1 کلادفلر ذخیره می‌کند. درخواست /api/leaderboard هم برترین‌های امروز و تالار افتخار همه زمان‌ها را برمی‌گرداند.',
  ],
  'modal.s4t': ['4 · Feels native in Telegram', '۴ · داخل تلگرام بومی حس می‌شود'],
  'modal.s4d': [
    'Official Mini Apps SDK: BackButton, haptics, viewport resizing and Telegram-native score sharing. Also works in any normal browser.',
    'با SDK رسمی مینی‌اپ: دکمه برگشت، لرزش، تنظیم اندازه صفحه و اشتراک‌گذاری امتیاز در تلگرام. در مرورگر معمولی هم کار می‌کند.',
  ],
  'modal.live': ['Live Worker status', 'وضعیت زنده ورکر'],
  'modal.statusMode': ['Mode', 'حالت'],
  'modal.statusLatency': ['Latency', 'تأخیر'],
  'modal.statusD1': ['Leaderboard DB', 'دیتابیس جدول'],
  'modal.statusDay': ['Daily seed', 'چالش روزانه'],
  'modal.online': ['Connected', 'متصل'],
  'modal.offline': ['Static preview', 'پیش‌نمایش استاتیک'],
  'modal.bound': ['D1 attached', 'D1 متصل'],
  'modal.notBound': ['D1 not bound', 'D1 وصل نیست'],
  'modal.previewNote': [
    'You are looking at the static build. Everything is playable; deploy the Worker (npm run worker:deploy) to switch on signed runs and the global leaderboard.',
    'شما نسخه استاتیک را می‌بینید. همه‌چیز قابل بازی است؛ برای فعال‌شدن امضای دورها و جدول جهانی، ورکر را دیپلوی کنید (npm run worker:deploy).',
  ],
  'modal.close': ['Back to the arcade', 'برگشت به آرکید'],
  'modal.diagramTelegram': ['Telegram', 'تلگرام'],
  'modal.diagramWorker': ['1 Worker', '۱ ورکر'],
  'modal.diagramAssets': ['Static games', 'بازی‌های استاتیک'],
  'modal.diagramD1': ['D1 leaderboard', 'جدول D1'],
  'game.back': ['All games', 'همه بازی‌ها'],
  'game.backAria': ['Back to all games', 'برگشت به همه بازی‌ها'],
  'game.soundAria': ['Toggle sound', 'روشن یا خاموش کردن صدا'],
  'game.pauseAria': ['Pause game', 'توقف بازی'],
  'game.resumeAria': ['Resume game', 'ادامه بازی'],
  'game.loading': ['Warming up the daily run…', 'آماده‌سازی دور روزانه…'],
  'game.loadingSlow': ['Still waking the Worker…', 'ورکر دارد بیدار می‌شود…'],
  'game.daily': ['Daily challenge', 'چالش روزانه'],
  'game.pausedKicker': ['TAKE FIVE', 'پنج دقیقه استراحت'],
  'game.pausedTitle': ['PAUSED', 'توقف'],
  'game.pausedSub': ['The arcade will wait. Your streak will too.', 'آرکید منتظر می‌ماند، رکوردت هم همین‌طور.'],
  'game.howTo': ['How to play', 'راهنمای بازی'],
  'game.resume': ['Resume', 'ادامه'],
  'game.restart': ['Start over', 'از اول'],
  'game.quit': ['All games', 'همه بازی‌ها'],
  'result.kicker': ['ROUND OVER', 'پایان دور'],
  'result.score': ['SCORE', 'امتیاز'],
  'result.newBest': ['NEW PERSONAL BEST', 'رکورد شخصی جدید!'],
  'result.best': ['Personal best', 'بهترین رکورد شخصی'],
  'result.leaderboard': ['Leaderboard', 'جدول امتیازها'],
  'result.today': ['Today', 'امروز'],
  'result.allTime': ['All-time', 'همه زمان‌ها'],
  'result.loading': ['Fetching scores…', 'در حال گرفتن امتیازها…'],
  'result.emptyOnline': ['Nobody has scored today yet. Claim first place!', 'هنوز کسی امروز امتیاز نگرفته. نفر اول شو!'],
  'result.emptyAll': ['The hall of fame is empty. Be the first legend.', 'تالار افتخار خالی است. اولین افسانه باش.'],
  'result.preview': ['Static preview — global board needs the Worker.', 'پیش‌نمایش استاتیک — جدول جهانی به ورکر نیاز دارد.'],
  'result.localBoard': ['Scores from this device', 'امتیازهای همین دستگاه'],
  'result.offlineEmpty': ['No local scores yet. Finish a run to set your first record.', 'هنوز امتیازی روی این دستگاه نیست. یک دور کامل بازی کن.'],
  'result.namePlaceholder': ['Your nickname', 'اسم بازیکن'],
  'result.nameAria': ['Nickname for the leaderboard', 'اسم برای جدول امتیازها'],
  'result.submit': ['Submit', 'ثبت امتیاز'],
  'result.submitting': ['Signing with Worker…', 'در حال ثبت در ورکر…'],
  'result.saved': ['Saved · #{rank} today · Worker-verified ⚡', 'ثبت شد · رتبه {rank} امروز · تأییدشده توسط ورکر ⚡'],
  'result.demoVerified': ['Verified by Worker, but D1 is not bound — not stored.', 'ورکر تأیید کرد، ولی D1 وصل نیست و ذخیره نشد.'],
  'result.runUsed': ['This run was already submitted.', 'این دور قبلاً ثبت شده بود.'],
  'result.submitFailed': ['Worker unreachable — score saved locally.', 'ورکر در دسترس نبود — امتیاز روی همین دستگاه ذخیره شد.'],
  'result.badName': ['Pick a nickname (1–14 characters).', 'یک اسم ۱ تا ۱۴ حرفی انتخاب کن.'],
  'result.localOnly': ['Offline run — saved on this device.', 'دور آفلاین — روی همین دستگاه ذخیره شد.'],
  'result.verified': ['Worker-verified', 'تأییدشده توسط ورکر'],
  'result.localRun': ['Local run', 'دور محلی'],
  'result.playAgain': ['Play again', 'دوباره بازی کن'],
  'result.share': ['Share score', 'اشتراک امتیاز'],
  'result.home': ['All games', 'همه بازی‌ها'],
  'result.shareText': [
    'I scored {score} in {game} 🎮 Can you beat me? Play free in Telegram:',
    'تو بازی {game} امتیاز {score} گرفتم 🎮 می‌تونی بزنی؟ رایگان در تلگرام بازی کن:',
  ],
  'result.copied': ['Score copied — paste it anywhere!', 'متن امتیاز کپی شد؛ هرجا خواستی بفرست!'],
  'result.shareFailed': ['Could not open sharing — copy the score manually.', 'اشتراک‌گذاری باز نشد؛ امتیاز را دستی کپی کن.'],
  'result.rank': ['#{rank}', '#{rank}'],
  'result.you': ['you', 'تو'],
  'result.points': ['pts', 'امتیاز'],
  'toast.tapToStart': ['Tap to start', 'برای شروع بزن'],
  'toast.online': ['Worker connected — daily seeds and leaderboards are live!', 'ورکر وصل شد — چالش روزانه و جدول امتیازها فعال است!'],
  'toast.offline': ['Preview mode — deploy the Worker to go global.', 'حالت پیش‌نمایش — برای جدول جهانی ورکر را دیپلوی کن.'],
  'toast.replay': ['Fresh run, same daily seed. Go!', 'دور تازه با همان چالش روزانه. برو!'],
  'toast.shared': ['Shared!', 'به اشتراک گذاشته شد!'],
  'common.close': ['Close', 'بستن'],
  'common.you': ['You', 'تو'],
};

let currentLang: Lang = 'en';

export function setLang(lang: Lang): void {
  currentLang = lang;
}

export function getLang(): Lang {
  return currentLang;
}

export function isRtl(lang: Lang = currentLang): boolean {
  return lang === 'fa';
}

export function t(key: string, vars?: Record<string, string | number>, lang: Lang = currentLang): string {
  const entry = STRINGS[key];
  let text = entry ? (lang === 'fa' ? entry[1] : entry[0]) : key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) text = text.split(`{${k}}`).join(String(v));
  }
  return text;
}

export function pick(loc: { en: string; fa: string }, lang: Lang = currentLang): string {
  return lang === 'fa' ? loc.fa : loc.en;
}

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function faDigits(value: string | number, lang: Lang = currentLang): string {
  const s = String(value);
  if (lang !== 'fa') return s;
  return s.replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

export function fmtNumber(value: number, lang: Lang = currentLang): string {
  const n = Math.round(value);
  const grouped = n.toLocaleString('en-US');
  return lang === 'fa' ? faDigits(grouped, lang).replace(/,/g, '٬') : grouped;
}

export function fmtDate(day: string, lang: Lang = currentLang): string {
  try {
    const d = new Date(`${day}T12:00:00Z`);
    return d.toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  } catch {
    return day;
  }
}

export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}
