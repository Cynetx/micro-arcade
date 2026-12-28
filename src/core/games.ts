export const GAME_IDS = ['kabob', 'tornado', 'sumo', 'echo', 'woolly'] as const;
export type GameId = (typeof GAME_IDS)[number];

export interface Localized {
  en: string;
  fa: string;
}

export interface Verdict {
  min: number;
  title: Localized;
  note: Localized;
}

export interface GameMeta {
  id: GameId;
  num: string;
  title: Localized;
  /** Always-Latin title for accents / side panels. */
  latin: string;
  tag: Localized;
  blurb: Localized;
  howTo: Localized;
  controls: Localized;
  kind: Localized;
  palette: {
    card: string;
    cardInk: string;
    accent: string;
    /** Readable ink colour placed on top of `accent` fills. */
    accentInk: string;
    accent2: string;
    bg: string;
    side: string;
    sideInk: string;
    sheet: string;
    sheetInk: string;
  };
  verdicts: Verdict[];
}

export const GAMES: Record<GameId, GameMeta> = {
  kabob: {
    id: 'kabob',
    num: '01',
    title: { en: 'KABOB RUSH', fa: 'کبابچی' },
    latin: 'KABOB RUSH',
    tag: { en: 'Flip it before it burns.', fa: 'قبل از سوختن بچرخونش!' },
    blurb: {
      en: 'Three skewers, one roaring grill and a very narrow perfect window. Keep your cool and feed the whole street.',
      fa: 'سه سیخ، یک منقل شعله‌ور و یک لحظه طلایی خیلی باریک. خونسرد باش و تمام کوچه را سیر کن.',
    },
    howTo: {
      en: 'Tap a skewer (or press 1 / 2 / 3) when its doneness meter enters the green zone to flip it. Both sides perfect = Chef’s Kiss bonus. Raw sides lose points; burnt skewers cost a heart. Three hearts, endless orders.',
      fa: 'وقتی نشانگر پخت سیخ به ناحیه سبز رسید، روی آن بزن (یا کلید ۱ / ۲ / ۳) تا بچرخد. هر دو طرف عالی = پاداش بوسه سرآشپز. طرف خام امتیاز ندارد و سیخ سوخته یک قلب کم می‌کند. سه قلب و سفارش‌های بی‌پایان.',
    },
    controls: { en: 'TAP A SKEWER · 1 2 3', fa: 'روی سیخ بزن · ۱ ۲ ۳' },
    kind: { en: 'TIMING', fa: 'زمان‌بندی' },
    palette: {
      card: '#F5A83C',
      cardInk: '#1D1109',
      accent: '#FF7A2F',
      accentInk: '#1D1109',
      accent2: '#2F7D62',
      bg: '#1B0F0B',
      side: '#2B140C',
      sideInk: '#FFE9C7',
      sheet: '#FFF3DC',
      sheetInk: '#1D1109',
    },
    verdicts: [
      {
        min: 700,
        title: { en: 'GRILL MAESTRO', fa: 'استاد منقل' },
        note: {
          en: 'The kebabs never stood a chance. Somebody give this chef a restaurant.',
          fa: 'هیچ سیخی جلودار این دست‌ها نبود. یکی به این آشپز رستوران بدهد!',
        },
      },
      {
        min: 380,
        title: { en: 'SAFFRON HANDS', fa: 'دست‌های زعفرانی' },
        note: {
          en: 'Charcoal-kissed, never burned. The line outside is getting long.',
          fa: 'بوی زغال می‌دهد، ولی هیچ‌کدام نسوخته. صف بیرون دارد طولانی می‌شود.',
        },
      },
      {
        min: 180,
        title: { en: 'NEIGHBORHOOD COOK', fa: 'آشپز محله' },
        note: {
          en: 'A little smoky, a lot tasty. The grill believes in you.',
          fa: 'کمی دودی، ولی خوشمزه. منقل به تو ایمان دارد.',
        },
      },
      {
        min: 70,
        title: { en: 'HUNGRY BEGINNER', fa: 'تازه‌کار گرسنه' },
        note: {
          en: 'Half dinner, half charcoal. Tomorrow we flip cleaner.',
          fa: 'نصفش شام شد، نصفش زغال. فردا تمیزتر می‌چرخانی.',
        },
      },
      {
        min: 0,
        title: { en: 'KITCHEN DISASTER', fa: 'آتش‌سوزی آشپزخانه' },
        note: {
          en: 'The smoke alarm is doing its best. The kebab is not.',
          fa: 'دزدگیر دود دارد تلاشش را می‌کند؛ کباب نه.',
        },
      },
    ],
  },
  tornado: {
    id: 'tornado',
    num: '02',
    title: { en: 'TINY TORNADO', fa: 'گردباد کوچک' },
    latin: 'TINY TORNADO',
    tag: { en: 'Start with a leaf. End with a Ferris wheel.', fa: 'با یک برگ شروع کن، با چرخ‌فلک تمام کن.' },
    blurb: {
      en: 'A very polite little storm with a very big appetite. Swirl through a sunny paper town and swallow everything smaller than you.',
      fa: 'یک طوفان کوچک و مؤدب با اشتهایی خیلی بزرگ. در شهر کاغذی آفتابی بچرخ و هر چیزی که از خودت کوچک‌تر است ببلع.',
    },
    howTo: {
      en: 'Drag anywhere (or use WASD / arrows) to steer. Roll over objects smaller than your swirl to absorb them and grow. Objects that are still too big bounce you back. Chain snacks for a ×5 combo and swallow the Ferris wheel before the 50-second clock runs out!',
      fa: 'هرجا را بکش (یا با WASD / کلیدهای جهت) تا حرکت کنی. از روی چیزهایی که از گردبادت کوچک‌ترند رد شو تا ببلعی‌شان و بزرگ شوی. چیزهای بزرگ‌تر تو را پس می‌زنند. پشت‌سرهم بخور تا ضریب تا ×۵ برود و قبل از پایان ۵۰ ثانیه چرخ‌فلک را ببلع!',
    },
    controls: { en: 'DRAG TO STEER', fa: 'برای حرکت بکش' },
    kind: { en: 'PHYSICS', fa: 'فیزیک' },
    palette: {
      card: '#8AD2F0',
      cardInk: '#10354A',
      accent: '#FFD25E',
      accentInk: '#10354A',
      accent2: '#3D8F6B',
      bg: '#BFE8FA',
      side: '#3E9BC6',
      sideInk: '#0E3145',
      sheet: '#FFF9EB',
      sheetInk: '#10354A',
    },
    verdicts: [
      {
        min: 2400,
        title: { en: 'TOWN SWALLOWER', fa: 'بلعنده شهر' },
        note: {
          en: 'The Ferris wheel? Gone. The mayor has questions. You have snacks.',
          fa: 'چرخ‌فلک؟ رفت. شهردار سؤال دارد. تو میان‌وعده داری.',
        },
      },
      {
        min: 1500,
        title: { en: 'BREEZE WITH ATTITUDE', fa: 'نسیم پرخاشگر' },
        note: {
          en: 'Houses wobbled. Chickens filed complaints. Glorious chaos.',
          fa: 'خانه‌ها لرزیدند، مرغ‌ها شکایت کردند. هرج‌ومرج باشکوهی بود.',
        },
      },
      {
        min: 750,
        title: { en: 'SPINNING SPONGE', fa: 'اسفنج چرخان' },
        note: {
          en: 'Cars, stalls and a suspicious number of rubber ducks.',
          fa: 'ماشین‌ها، بساط‌ها و تعداد مشکوکی اردک لاستیکی!',
        },
      },
      {
        min: 250,
        title: { en: 'LEAF ENTHUSIAST', fa: 'عاشق برگ‌ها' },
        note: {
          en: 'A tidy little swirl. The town barely noticed — yet.',
          fa: 'یک گردباد کوچک و مرتب. شهر هنوز متوجه نشده… فعلاً.',
        },
      },
      {
        min: 0,
        title: { en: 'GENTLE DRAFT', fa: 'نسیم ملایم' },
        note: {
          en: 'You lifted three leaves and one very confused napkin.',
          fa: 'سه برگ و یک دستمال کاغذی گیج را بلند کردی.',
        },
      },
    ],
  },
  sumo: {
    id: 'sumo',
    num: '03',
    title: { en: 'POCKET SUMO', fa: 'سوموی جیبی' },
    latin: 'POCKET SUMO',
    tag: { en: 'One thumb. One ring. No excuses.', fa: 'یک انگشت، یک تشک، بدون بهانه.' },
    blurb: {
      en: 'Five increasingly enormous rikishi stand between you and the salt bucket. Find the beat, close the ring and push.',
      fa: 'پنج سوموکار روزبه‌روز بزرگ‌تر بین تو و سطل نمک ایستاده‌اند. ضرب را پیدا کن، حلقه را ببند و هُل بده.',
    },
    howTo: {
      en: 'A golden ring closes around your wrestler on every beat. Tap anywhere (or press Space) just as it closes for a DOKKOI power push. Early taps are tiny nudges. Watch the opponent’s red wind-up — it means a big shove is coming. Push your rival out of the ring to win the bout. Three salt bags keep you in the tournament.',
      fa: 'روی هر ضرب، یک حلقه طلایی دور کشتی‌گیرت بسته می‌شود. درست لحظه بسته‌شدن، هر جا بزن (یا Space) تا هُل قدرتی «دوکوی» بدهی. زدن‌های زودهنگام فقط تکان کوچک‌اند. آماده‌باش قرمز حریف یعنی هُل سنگین در راه است. حریف را از تشک بیرون بینداز تا بُرد را بگیری. سه کیسه نمک تو را در مسابقه نگه می‌دارد.',
    },
    controls: { en: 'TAP ON THE RING', fa: 'روی حلقه بزن' },
    kind: { en: 'RHYTHM', fa: 'ضرب‌آهنگ' },
    palette: {
      card: '#E95736',
      cardInk: '#FFF4DC',
      accent: '#1F3A5F',
      accentInk: '#FFF4DC',
      accent2: '#F4C95D',
      bg: '#F3E7CF',
      side: '#C7432A',
      sideInk: '#FFF4DC',
      sheet: '#FFF8EA',
      sheetInk: '#1D2946',
    },
    verdicts: [
      {
        min: 3000,
        title: { en: 'GRAND CHAMPION', fa: 'قهرمان بزرگ' },
        note: {
          en: 'Five rikishi, zero sweat. The salt is extra salty today.',
          fa: 'پنج حریف، صفر قطره عرق. نمک امروز نمک‌تر هم شده.',
        },
      },
      {
        min: 1900,
        title: { en: 'RING READER', fa: 'خواننده تشک' },
        note: {
          en: 'You heard every beat before it landed. The crowd is bowing.',
          fa: 'هر ضرب را قبل از فرود شنیدی. تماشاگران دارند تعظیم می‌کنند.',
        },
      },
      {
        min: 1000,
        title: { en: 'THUNDEROUS THUMB', fa: 'شست رعدآسا' },
        note: {
          en: 'Heavy hands, decent rhythm, a few sore muscles tomorrow.',
          fa: 'دست‌های سنگین، ضرب خوب، و چند عضله دردناک برای فردا.',
        },
      },
      {
        min: 450,
        title: { en: 'RING ROOKIE', fa: 'تازه‌وارد تشک' },
        note: {
          en: 'You pushed. They pushed back. Progress!',
          fa: 'هُل دادی، آن‌ها هم هُل دادند. این خودش پیشرفت است!',
        },
      },
      {
        min: 0,
        title: { en: 'FLYING SALT BAG', fa: 'کیسه نمک پرنده' },
        note: {
          en: 'The ring is slippery, the rhythm takes practice. Dust off and bow.',
          fa: 'تشک لیز است و ضرب تمرین می‌خواهد. گردوخاک را بتکان و تعظیم کن.',
        },
      },
    ],
  },
  echo: {
    id: 'echo',
    num: '04',
    title: { en: 'ECHO BAT', fa: 'خفاش پژواک' },
    latin: 'ECHO BAT',
    tag: { en: 'The cave is dark. Scream.', fa: 'غار تاریک است. جیغ بزن!' },
    blurb: {
      en: 'A tiny bat, a very dark cave and one neat trick: every flap sends a sonar ripple that paints the rock in warm light.',
      fa: 'یک خفاش کوچک، یک غار خیلی تاریک و یک ترفند باحال: هر بال‌زدن یک موج پژواک می‌فرستد که سنگ را با نور گرم رنگ می‌کند.',
    },
    howTo: {
      en: 'Hold anywhere (or Space) to flap upward. Every press sends an echo ring that briefly reveals the cave walls and fireflies. Steer through the glowing gaps, grab fireflies for bonus points and don’t run out of hearts. The cave gets faster the deeper you fly.',
      fa: 'هر جا را نگه دار (یا Space) تا بال بزنی و بالا بروی. هر فشار یک حلقه پژواک می‌فرستد که دیواره‌های غار و کرم‌های شب‌تاب را لحظه‌ای نشان می‌دهد. از میان شکاف‌های روشن رد شو، کرم‌های شب‌تاب را بگیر و قلبت تمام نشود. هرچه جلوتر بروی غار سریع‌تر می‌شود.',
    },
    controls: { en: 'HOLD TO FLAP', fa: 'نگه دار تا بال بزند' },
    kind: { en: 'REFLEX', fa: 'واکنش' },
    palette: {
      card: '#1A1D3A',
      cardInk: '#F8E7BF',
      accent: '#F5CE7A',
      accentInk: '#2A1D0B',
      accent2: '#8E7DF2',
      bg: '#070912',
      side: '#10132B',
      sideInk: '#F8E7BF',
      sheet: '#11142B',
      sheetInk: '#F8E7BF',
    },
    verdicts: [
      {
        min: 900,
        title: { en: 'MOON BAT', fa: 'خفاش ماه‌نشین' },
        note: {
          en: 'You echolocated your way into legend. The cave hums your name.',
          fa: 'با پژواک خودت به افسانه تبدیل شدی. غار اسمت را زیر لب زمزمه می‌کند.',
        },
      },
      {
        min: 480,
        title: { en: 'CAVE PILOT', fa: 'خلبان غار' },
        note: {
          en: 'Smooth flying, sharp ears. The fireflies never saw you coming.',
          fa: 'پرواز نرم، گوش‌های تیز. کرم‌های شب‌تاب اصلاً ندیدند از کجا آمدی.',
        },
      },
      {
        min: 240,
        title: { en: 'NIGHT GLIDER', fa: 'گلایدر شب' },
        note: {
          en: 'A fine flight. A few wall kisses, but the night is long.',
          fa: 'پرواز خوبی بود. چند بوسه با دیوار، ولی شب هنوز دراز است.',
        },
      },
      {
        min: 90,
        title: { en: 'ECHO ROOKIE', fa: 'تازه‌کار پژواک' },
        note: {
          en: 'The cave is starting to make sense. Keep those ears open.',
          fa: 'غار کم‌کم دارد قابل‌فهم می‌شود. گوش‌هایت را باز نگه دار.',
        },
      },
      {
        min: 0,
        title: { en: 'CONFUSED MOTH', fa: 'شب‌پره گیج' },
        note: {
          en: 'Wrong cave, wrong night, right attitude.',
          fa: 'غار اشتباه، شب اشتباه، ولی روحیه درست!',
        },
      },
    ],
  },
  woolly: {
    id: 'woolly',
    num: '05',
    title: { en: 'WOOLLY BARBER', fa: 'آرایشگاه پشمی' },
    latin: 'WOOLLY BARBER',
    tag: { en: 'He came in for a trim. Leave him a masterpiece.', fa: 'برای اصلاح آمد؛ یک شاهکار تحویلش بده.' },
    blurb: {
      en: 'One extremely fluffy sheep, three very specific hairstyles. Grab the clippers and trim outside the dotted lines — oddly satisfying, mildly stressful.',
      fa: 'یک گوسفند فوق‌العاده پشمالو، سه مدل موی خیلی خاص. قیچی را بردار و بیرون خط‌چین را بزن — عجیب‌آرام‌کننده و کمی هم استرس‌زا!',
    },
    howTo: {
      en: 'Drag the clipper across the wool to shave it away. Leave as much wool as possible inside the dotted shape and remove everything outside it. Tap DONE early for a time bonus, or let the timer judge your work. Three sheep, one score — be honest with the clippers.',
      fa: 'قیچی را روی پشم بکش تا کوتاه شود. هرچه پشم بیشتری داخل شکل خط‌چین نگه داری و بیرون آن را کامل بزنی، بهتر است. اگر زود تمام کردی «تمام» را بزن تا پاداش زمان بگیری، وگرنه زمان‌سنج کارت را قضاوت می‌کند. سه گوسفند، یک امتیاز — با وجدان کار کن!',
    },
    controls: { en: 'DRAG TO CLIP', fa: 'برای اصلاح بکش' },
    kind: { en: 'PRECISION', fa: 'دقت' },
    palette: {
      card: '#F39D8C',
      cardInk: '#2A332C',
      accent: '#2F7D62',
      accentInk: '#FFF8EC',
      accent2: '#F7D46B',
      bg: '#CFE8D8',
      side: '#EBC0B6',
      sideInk: '#3A2A24',
      sheet: '#FFF8EC',
      sheetInk: '#26332B',
    },
    verdicts: [
      {
        min: 290,
        title: { en: 'MASTER BARBER', fa: 'آرایشگر استاد' },
        note: {
          en: 'Those sheep are walking out like they own the meadow. Pure wool art.',
          fa: 'این گوسفندها طوری بیرون می‌روند که انگار مالک چمن‌زارند. هنر ناب پشمی!',
        },
      },
      {
        min: 225,
        title: { en: 'WOOL WHISPERER', fa: 'زبان‌فهم پشم' },
        note: {
          en: 'Sharp lines, happy sheep, only a few accidental bald patches.',
          fa: 'خط‌های تمیز، گوسفندهای خوشحال و فقط چند تکه طاسِ اتفاقی.',
        },
      },
      {
        min: 155,
        title: { en: 'PROMISING SNIPPER', fa: 'قیچی‌زن آینده‌دار' },
        note: {
          en: 'The vision is there. The clippers just need a little more listening.',
          fa: 'ایده را داری؛ قیچی فقط باید کمی بیشتر به حرفت گوش بدهد.',
        },
      },
      {
        min: 85,
        title: { en: 'ENTHUSIASTIC TRIMMER', fa: 'پشم‌زن پرشور' },
        note: {
          en: 'It’s… abstract. The sheep respects the boldness.',
          fa: 'خیلی… انتزاعی است. گوسفند جسارتت را تحسین می‌کند.',
        },
      },
      {
        min: 0,
        title: { en: 'SHEEP’S REVENGE', fa: 'انتقام گوسفند' },
        note: {
          en: 'You may have invented a new shape. The sheep would like a hat.',
          fa: 'ظاهراً یک شکل جدید اختراع کرده‌ای. گوسفند تقاضای کلاه دارد.',
        },
      },
    ],
  },
};

export const GAME_LIST: GameMeta[] = GAME_IDS.map((id) => GAMES[id]);

export function isGameId(value: string): value is GameId {
  return (GAME_IDS as readonly string[]).includes(value);
}

export function verdictFor(meta: GameMeta, score: number): Verdict {
  for (const v of meta.verdicts) {
    if (score >= v.min) return v;
  }
  return meta.verdicts[meta.verdicts.length - 1];
}
