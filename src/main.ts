import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/space-grotesk/index.css';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/600.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import './styles.css';

import { GAME_IDS, GAME_LIST, GAMES, isGameId, type GameId, type GameMeta } from './core/games';
import { fmtDate, fmtNumber, getLang, isRtl, pick, setLang, t, todayUtc, type Lang } from './core/i18n';
import { posterSvg } from './core/posters';
import { ArcadeStore } from './core/store';
import { ArcadeAudio } from './core/audio';
import { checkMembership, getApiHealth, pingHealth, startRun, type ApiHealth, type MembershipStatus } from './core/api';
import { GameHost } from './core/host';
import { hapticSelect, initTelegram, openTelegramUrl, setBackButton, setClosingConfirmation, setTelegramChrome, telegramAvailable, telegramUserName } from './core/telegram';

const hubEl = document.getElementById('hub-view') as HTMLElement;
const gameEl = document.getElementById('game-view') as HTMLElement;
const modalRoot = document.getElementById('modal-root') as HTMLElement;
const toastRoot = document.getElementById('toast-root') as HTMLElement;
const bootScreen = document.getElementById('boot-screen') as HTMLElement;
const bootBar = document.getElementById('boot-bar-fill') as HTMLElement;
const bootStatus = document.getElementById('boot-status') as HTMLElement;

const store = new ArcadeStore();
const audio = new ArcadeAudio();
setLang(store.data.settings.lang);
audio.setMuted(store.data.settings.muted);

let host: GameHost | null = null;
let hostId: GameId | null = null;
let showingGame = false;
let modalOpen = false;
let currentRouteKey = '';
let health: ApiHealth = getApiHealth();
let pinging = true;
let modalFocusBefore: HTMLElement | null = null;
let joinGateActive = false;

const nextFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));

function L(en: string, fa: string): string {
  return getLang() === 'fa' ? fa : en;
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

function defaultName(): string {
  return store.data.player.name || telegramUserName() || L('Player', 'مهمان');
}

function setDocumentChrome(): void {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.documentElement.dir = isRtl(lang) ? 'rtl' : 'ltr';
  document.title = t('hub.seoTitle');
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = showingGame && hostId ? GAMES[hostId].palette.bg : '#F2ECDF';
}

// ── Toasts ─────────────────────────────────────────────────────────────────

function toast(message: string, ms = 2400): void {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toastRoot.appendChild(el);
  while (toastRoot.children.length > 3) toastRoot.firstElementChild?.remove();
  window.setTimeout(() => {
    el.classList.add('out');
    window.setTimeout(() => el.remove(), 260);
  }, ms);
}

// ── Hub markup ─────────────────────────────────────────────────────────────

function apiPillState(): { cls: string; text: string } {
  if (health.online) {
    const ms = health.latencyMs ?? 0;
    const msStr = getLang() === 'fa' ? fmtNumber(ms, 'fa') : String(ms);
    return { cls: health.d1 ? 'online' : 'online warn', text: t(health.d1 ? 'hub.onlineD1' : 'hub.onlineNoD1', { ms: msStr }) };
  }
  if (pinging) return { cls: 'checking', text: t('hub.checking') };
  return { cls: 'offline', text: t('hub.offline') };
}

function starPoints(cx: number, cy: number, outer: number, inner: number, points = 14): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

function hubTemplate(lang: Lang): string {
  const L2 = (en: string, fa: string): string => (lang === 'fa' ? fa : en);
  const ticker = t('hub.ticker');
  const tickerTrack = (ticker.repeat(4)).trim();
  const soundLabel = store.data.settings.muted ? t('hub.soundOff') : t('hub.soundOn');
  const pill = apiPillState();

  const cards = GAME_LIST.map((m) => {
    const best = store.bestFor(m.id)?.score ?? 0;
    const title = pick(m.title, lang);
    const alt = lang === 'en' ? m.title.fa : m.latin;
    const parts = [
      m.id === 'kabob' ? 'gc-big' : '',
      m.id === 'tornado' ? 'gc-wide' : '',
      m.id === 'woolly' ? 'gc-mid' : '',
    ]
      .filter(Boolean)
      .join(' ');
    return `
      <a class="game-card gc-${m.id} ${parts}" href="#/play/${m.id}" data-game="${m.id}" style="--c:${m.palette.card};--ci:${m.palette.cardInk};--a:${m.palette.accent};--a2:${m.palette.accent2}" aria-label="${esc(L2('Play ', 'بازی '))}${esc(title)}">
        <div class="gc-art">
          ${posterSvg(m.id)}
          <span class="gc-num">${m.num}</span>
          <span class="gc-kind">${esc(pick(m.kind, lang))}</span>
        </div>
        <div class="gc-body">
          <div class="gc-titles">
            <h3>${esc(title)}</h3>
            <span class="gc-alt">${esc(alt)}</span>
          </div>
          <p class="gc-tag">${esc(pick(m.tag, lang))}</p>
          <div class="gc-foot">
            <span class="gc-best">${lang === 'fa' ? 'رکورد' : 'BEST'} <b>${best ? fmtNumber(best, lang) : '—'}</b></span>
            <span class="gc-play">${lang === 'fa' ? 'بازی' : 'PLAY'} <i>→</i></span>
          </div>
        </div>
      </a>`;
  }).join('');

  return `
  <div class="hub" dir="${lang === 'fa' ? 'rtl' : 'ltr'}">
    <div class="hub-grain" aria-hidden="true"></div>
    <header class="hub-top">
      <a class="brand" href="#/" data-action="home" aria-label="MICRO ARCADE">
        <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <span class="brand-text">MICRO ARCADE<em>five tiny games, zero servers</em></span>
      </a>
      <div class="hub-top-right">
        <span class="api-pill ${pill.cls}" data-ref="apiPill"><i></i><span>${esc(pill.text)}</span></span>
        <button class="pill-btn lang-btn" type="button" data-action="lang" aria-label="${esc(t('hub.langAria'))}"><span class="globe">◎</span>${esc(t('hub.langLabel'))}</button>
        <button class="pill-btn sound-btn${store.data.settings.muted ? ' is-off' : ''}" type="button" data-action="sound" aria-label="${esc(t('hub.soundAria'))}" data-ref="soundBtn"><span class="snd-bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="sound-label">${esc(soundLabel)}</span></button>
      </div>
    </header>

    <main class="hub-main">
      <section class="hub-hero">
        <div class="hero-copy">
          <div class="hero-kicker"><span class="k-star">✳</span>${esc(t('hub.kicker'))}</div>
          <h1 class="hero-title">
            <span class="ht-line">${esc(t('hub.hero1'))}</span>
            <span class="ht-line"><em class="ht-hl">${esc(t('hub.hero2'))}</em></span>
            <span class="ht-line">${esc(t('hub.hero3'))}</span>
          </h1>
          <p class="hero-sub">${esc(t('hub.heroSub'))}</p>
          <div class="hero-actions">
            <button class="btn btn-ink btn-lg" type="button" data-action="random">${esc(t('hub.playRandom'))} <span class="btn-ic">↗</span></button>
            <button class="btn btn-outline btn-lg" type="button" data-action="how">${esc(t('hub.howItWorks'))} <span class="btn-ic q">?</span></button>
          </div>
          <div class="hero-meta">
            <span><b>${telegramAvailable() ? L2('Telegram detected', 'تلگرام شناسایی شد') : L2('Browser mode', 'حالت مرورگر')}</b></span>
            <span><b>${esc(fmtDate(todayUtc(), lang))}</b> · ${esc(L2('daily seeds live', 'چالش روزانه فعال'))}</span>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <svg class="hero-burst" viewBox="0 0 360 360">
            <defs><path id="hub-ring-path" d="M 180,180 m -134,0 a 134,134 0 1,1 268,0 a 134,134 0 1,1 -268,0" /></defs>
            <g class="burst-star"><polygon points="${starPoints(180, 180, 176, 148, 14)}" fill="#F4C95D" stroke="#171512" stroke-width="4" stroke-linejoin="round"/></g>
            <circle cx="180" cy="180" r="128" fill="#FFF3DC" stroke="#171512" stroke-width="4"/>
            <circle cx="180" cy="180" r="112" fill="none" stroke="#171512" stroke-width="2" stroke-dasharray="4 9" opacity=".35"/>
            <g class="burst-ring"><text class="burst-ring-text"><textPath href="#hub-ring-path" startOffset="0%">NO SERVERS • NO SLEEP • ONE WORKER • NO SERVERS • NO SLEEP • ONE WORKER • </textPath></text></g>
            <circle cx="180" cy="180" r="74" fill="#171512"/>
            <text x="180" y="197" text-anchor="middle" class="burst-zero">0</text>
            <text x="180" y="224" text-anchor="middle" class="burst-label">SERVERS</text>
          </svg>
          <div class="float-sticker sticker-a">${esc(L2('5 tiny games', '۵ بازی کوچک'))}</div>
          <div class="float-sticker sticker-b">${esc(L2('1 Worker', '۱ ورکر'))}</div>
          <div class="float-sticker sticker-c">${esc(L2('D1 leaderboards', 'جدول D1'))}</div>
        </div>
      </section>

      <div class="hub-ticker" aria-hidden="true"><div class="ticker-track">${esc(tickerTrack)}</div></div>

      <section class="hub-grid" aria-label="${esc(L2('Games', 'بازی‌ها'))}">
        ${cards}
      </section>

      <section class="hub-hood" id="how-strip">
        <div class="hood-copy">
          <span class="section-kicker">${esc(t('hub.underKicker'))}</span>
          <h2>${esc(t('hub.underTitle'))}</h2>
          <p>${esc(t('hub.underText'))}</p>
          <button class="btn btn-ink" type="button" data-action="how">${esc(t('hub.peek'))} <span class="btn-ic">→</span></button>
        </div>
        <div class="hood-diagram" aria-hidden="true">
          <div class="hd-node hd-tg"><span class="hd-tag">TG</span><b>TELEGRAM</b><small>Mini App shell</small></div>
          <div class="hd-link"><i></i><i></i><i></i></div>
          <div class="hd-node hd-worker"><span class="hd-tag">W</span><b>1 WORKER</b><small>/api/run/start · /api/score</small></div>
          <div class="hd-link"><i></i><i></i><i></i></div>
          <div class="hd-stack">
            <div class="hd-node hd-assets"><span class="hd-tag">ST</span><b>STATIC GAMES</b><small>Workers Assets</small></div>
            <div class="hd-node hd-d1"><span class="hd-tag">DB</span><b>D1 LEADERBOARD</b><small>daily + all-time</small></div>
          </div>
        </div>
      </section>
    </main>

    <footer class="hub-foot">
      <span>${esc(t('hub.footer'))}</span>
      <span class="foot-build">BUILD 1.0.0 · MICRO ARCADE</span>
    </footer>
  </div>`;
}

function renderHub(): void {
  setDocumentChrome();
  hubEl.innerHTML = hubTemplate(getLang());
  updateApiPill();
  updateSoundButton();
}

function updateApiPill(): void {
  const pill = hubEl.querySelector<HTMLElement>('[data-ref="apiPill"]');
  if (!pill) return;
  const state = apiPillState();
  pill.className = `api-pill ${state.cls}`;
  const span = pill.querySelector('span');
  if (span) span.textContent = state.text;
}

function updateSoundButton(): void {
  const btn = hubEl.querySelector<HTMLButtonElement>('[data-ref="soundBtn"]');
  if (!btn) return;
  const muted = store.data.settings.muted;
  btn.classList.toggle('is-off', muted);
  btn.setAttribute('aria-label', t('hub.soundAria'));
  const label = btn.querySelector('.sound-label');
  if (label) label.textContent = muted ? t('hub.soundOff') : t('hub.soundOn');
}

// ── Hub interactions ───────────────────────────────────────────────────────

function toggleSound(): void {
  void audio.ensure();
  const next = !store.data.settings.muted;
  store.setMuted(next);
  audio.setMuted(next);
  if (!next) audio.click();
  updateSoundButton();
  if (host) {
    // Host updates its own icon; nothing else to do while in a game.
  }
}

function toggleLanguage(): void {
  void audio.ensure();
  const next: Lang = getLang() === 'en' ? 'fa' : 'en';
  setLang(next);
  store.setLang(next);
  audio.click();
  hapticSelect();
  renderHub();
  if (modalOpen) renderHowModal();
}

function openHowModal(): void {
  void audio.ensure();
  audio.click();
  hapticSelect();
  modalFocusBefore = document.activeElement as HTMLElement | null;
  modalOpen = true;
  renderHowModal();
  modalRoot.classList.remove('hidden');
  window.requestAnimationFrame(() => modalRoot.querySelector<HTMLButtonElement>('[data-action="close-how"]')?.focus({ preventScroll: true }));
}

function closeHowModal(): void {
  if (!modalOpen) return;
  modalOpen = false;
  modalRoot.classList.add('hidden');
  modalRoot.innerHTML = '';
  modalFocusBefore?.focus?.({ preventScroll: true });
}

function howModalTemplate(): string {
  const h = health;
  const ms = h.latencyMs !== null ? (getLang() === 'fa' ? fmtNumber(h.latencyMs, 'fa') : String(h.latencyMs)) : '—';
  const mode = h.online ? t('modal.online') : pinging ? t('hub.checking') : t('modal.offline');
  const db = h.online ? (h.d1 ? t('modal.bound') : t('modal.notBound')) : '—';
  const steps: Array<[string, string]> = [
    ['modal.s1t', 'modal.s1d'],
    ['modal.s2t', 'modal.s2d'],
    ['modal.s3t', 'modal.s3d'],
    ['modal.s4t', 'modal.s4d'],
  ];
  return `
  <div class="modal-layer" role="presentation">
    <div class="modal-backdrop" data-action="close-how"></div>
    <section class="how-card" role="dialog" aria-modal="true" aria-labelledby="how-title">
      <button class="how-close" type="button" data-action="close-how" aria-label="${esc(t('common.close'))}">×</button>
      <div class="how-head">
        <span class="section-kicker">${esc(t('modal.kicker'))}</span>
        <h2 id="how-title">${esc(t('modal.title'))}</h2>
        <p>${esc(t('modal.sub'))}</p>
      </div>
      <div class="how-grid">
        ${steps
          .map(
            ([tk, dk], i) => `
          <div class="how-step">
            <span class="how-num">${String(i + 1).padStart(2, '0')}</span>
            <h3>${esc(t(tk))}</h3>
            <p>${esc(t(dk))}</p>
          </div>`,
          )
          .join('')}
      </div>
      <div class="how-live">
        <div class="how-live-head"><span class="section-kicker">${esc(t('modal.live'))}</span><span class="api-pill ${apiPillState().cls}"><i></i><span>${esc(apiPillState().text)}</span></span></div>
        <div class="how-live-grid">
          <div><span>${esc(t('modal.statusMode'))}</span><b>${esc(mode)}</b></div>
          <div><span>${esc(t('modal.statusLatency'))}</span><b>${h.online ? esc(ms) + ' ms' : '—'}</b></div>
          <div><span>${esc(t('modal.statusD1'))}</span><b>${esc(db)}</b></div>
          <div><span>${esc(t('modal.statusDay'))}</span><b>${esc(fmtDate(h.day || todayUtc()))}</b></div>
        </div>
        ${!h.online ? `<p class="how-note">${esc(t('modal.previewNote'))}</p>` : ''}
      </div>
      <div class="how-foot">
        <code>GET /api/health · POST /api/run/start · POST /api/score · GET /api/leaderboard</code>
        <button class="btn btn-ink" type="button" data-action="close-how">${esc(t('modal.close'))}</button>
      </div>
    </section>
  </div>`;
}

function renderHowModal(): void {
  if (!modalOpen) return;
  modalRoot.innerHTML = howModalTemplate();
}

function playRandom(): void {
  const current = hostId;
  const choices = GAME_IDS.filter((id) => id !== current);
  const id = choices[Math.floor(Math.random() * choices.length)];
  void audio.ensure();
  audio.click();
  hapticSelect();
  location.hash = `#/play/${id}`;
}

hubEl.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  const card = target.closest<HTMLAnchorElement>('.game-card');
  if (card) {
    void audio.ensure();
    audio.click();
    hapticSelect();
    return; // the anchor's href handles navigation
  }
  const actionEl = target.closest<HTMLElement>('[data-action]');
  if (!actionEl) return;
  const action = actionEl.dataset.action;
  if (action === 'lang') toggleLanguage();
  else if (action === 'sound') toggleSound();
  else if (action === 'how') openHowModal();
  else if (action === 'random') playRandom();
  else if (action === 'home') {
    e.preventDefault();
    if (location.hash && location.hash !== '#/') location.hash = '#/';
  }
});

hubEl.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement;
  if (e.code === 'Space' || e.code === 'Enter') {
    const card = target.closest<HTMLAnchorElement>('.game-card');
    if (card) {
      e.preventDefault();
      card.click();
    }
  }
});

modalRoot.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  const actionEl = target.closest<HTMLElement>('[data-action="close-how"]');
  if (actionEl) {
    void audio.ensure();
    audio.click();
    closeHowModal();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && modalOpen) {
    e.preventDefault();
    closeHowModal();
  }
});

// ── Routing / game lifecycle ───────────────────────────────────────────────

function parseRoute(): { name: 'hub' } | { name: 'game'; id: GameId } | { name: 'invalid' } {
  const raw = location.hash.replace(/^#\/?/, '');
  if (!raw) return { name: 'hub' };
  if (raw.startsWith('play/')) {
    const id = raw.slice(5).split('?')[0];
    if (isGameId(id)) return { name: 'game', id };
    return { name: 'invalid' };
  }
  return { name: 'hub' };
}

function updateQa(): void {
  (window as unknown as { __MICRO_ARCADE__?: unknown }).__MICRO_ARCADE__ = {
    version: '1.0.0',
    getState: () => ({
      hash: location.hash,
      showingGame,
      hostId,
      lang: getLang(),
      modalOpen,
      host: host?.qaState() ?? null,
      online: health.online,
      d1: health.d1,
    }),
    getStore: () => JSON.parse(JSON.stringify(store.data)),
    getHealth: () => ({ ...health }),
    qaFinish: (score?: number) => host?.qaFinish(score),
    qaAutoShear: () => host?.qaAutoShear() ?? false,
    openGame: (id: GameId) => {
      location.hash = `#/play/${id}`;
    },
    audioTheme: () => 'qa',
  };
}

function destroyHost(): void {
  if (!host) return;
  host.destroy();
  host = null;
  hostId = null;
}

function showHub(): void {
  closeHowModal();
  destroyHost();
  showingGame = false;
  document.body.classList.remove('in-game');
  gameEl.classList.add('hidden');
  gameEl.innerHTML = '';
  hubEl.classList.remove('hidden');
  setTelegramChrome('#F2ECDF', '#F2ECDF');
  audio.setTheme('hub');
  audio.setPaused(false);
  setBackButton(false);
  setClosingConfirmation(false);
  renderHub();
  window.scrollTo(0, 0);
  void refreshHealth();
  updateQa();
}

function openGame(id: GameId): void {
  if (joinGateActive) return;
  closeHowModal();
  destroyHost();
  showingGame = true;
  hubEl.classList.add('hidden');
  gameEl.classList.remove('hidden');
  document.body.classList.add('in-game');
  hostId = id;
  const meta: GameMeta = GAMES[id];
  setTelegramChrome(meta.palette.bg, meta.palette.bg);
  setDocumentChrome();
  void audio.ensure();
  host = new GameHost(gameEl, meta, {
    store,
    audio,
    defaultName: defaultName(),
    getRun: (gid) => startRun(gid),
    onExit: () => exitToHub(),
    onToggleSound: () => {
      toggleSound();
      return store.data.settings.muted;
    },
  });
  window.scrollTo(0, 0);
  updateQa();
}

function exitToHub(): void {
  destroyHost();
  currentRouteKey = 'hub';
  if (location.hash !== '#/' && location.hash !== '') {
    try {
      history.replaceState(null, '', `${location.pathname}${location.search}#/`);
    } catch {
      location.hash = '#/';
    }
  }
  showHub();
}

function handleRoute(): void {
  if (joinGateActive) {
    currentRouteKey = 'hub';
    showHub();
    return;
  }
  const route = parseRoute();
  if (route.name === 'invalid') {
    try {
      history.replaceState(null, '', `${location.pathname}${location.search}#/`);
    } catch {
      /* ignore */
    }
    currentRouteKey = '';
    handleRoute();
    return;
  }
  if (route.name === 'hub') {
    if (currentRouteKey === 'hub' && !showingGame) return;
    currentRouteKey = 'hub';
    showHub();
    return;
  }
  const key = `game:${route.id}`;
  if (currentRouteKey === key && showingGame) return;
  currentRouteKey = key;
  openGame(route.id);
}

function handleBack(): void {
  if (modalOpen) {
    closeHowModal();
    return;
  }
  if (host) {
    host.handleTelegramBack();
    return;
  }
  if (showingGame) {
    exitToHub();
    return;
  }
  if (location.hash && location.hash !== '#/' && location.hash !== '#') location.hash = '#/';
}

// ── Health & boot ──────────────────────────────────────────────────────────

function joinGateMarkup(status: MembershipStatus, busy: boolean, note: string): string {
  const fa = getLang() === 'fa';
  return `
    <div class="join-card" role="dialog" aria-modal="true" aria-labelledby="join-title">
      <span class="join-kicker">${fa ? 'عضویت اجباری' : 'MEMBERS ONLY'}</span>
      <h2 id="join-title">${fa ? 'برای بازی اول عضو کانال شو' : 'Join our channel to play'}</h2>
      <p>${fa ? 'برای استفاده از میکرو آرکید اول باید عضو کانال ما بشی. بعد از عضویت، دکمهٔ «عضو شدم» رو بزن.' : 'Micro Arcade is for channel members. Join the channel, then tap “I joined”.'}</p>
      <div class="join-actions">
        ${status.joinUrl ? `<button type="button" class="btn btn-ink btn-lg" data-join="open">${fa ? '📢 عضویت در کانال' : '📢 Join the channel'}</button>` : ''}
        <button type="button" class="btn btn-outline btn-lg" data-join="check"${busy ? ' disabled' : ''}>${busy ? (fa ? 'در حال بررسی…' : 'Checking…') : (fa ? '✅ عضو شدم، بررسی کن' : '✅ I joined — check again')}</button>
      </div>
      ${note ? `<div class="join-note" role="status">${esc(note)}</div>` : ''}
    </div>`;
}

function showJoinGate(status: MembershipStatus): void {
  joinGateActive = true;
  let el = document.getElementById('join-gate');
  if (!el) {
    el = document.createElement('div');
    el.id = 'join-gate';
    el.className = 'join-gate';
    document.body.appendChild(el);
  }
  const gate = el;
  const paint = (busy: boolean, note = ''): void => {
    gate.innerHTML = joinGateMarkup(status, busy, note);
  };
  gate.onclick = (e: MouseEvent): void => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-join]');
    if (!target) return;
    const action = target.dataset.join;
    if (action === 'open' && status.joinUrl) {
      hapticSelect();
      openTelegramUrl(status.joinUrl);
      return;
    }
    if (action === 'check') {
      hapticSelect();
      paint(true);
      void checkMembership().then((next) => {
        if (next && (!next.required || next.member)) {
          hideJoinGate();
          return;
        }
        const fa = getLang() === 'fa';
        paint(
          false,
          next
            ? fa
              ? 'هنوز عضو کانال نشدی!'
              : 'You have not joined the channel yet!'
            : fa
              ? 'نتونستم وضعیت عضویتت رو چک کنم؛ کمی بعد دوباره امتحان کن.'
              : 'Could not check membership; try again in a moment.',
        );
      });
    }
  };
  paint(false);
}

function hideJoinGate(): void {
  joinGateActive = false;
  document.getElementById('join-gate')?.remove();
  handleRoute();
  void refreshHealth();
}

async function refreshHealth(): Promise<void> {
  pinging = true;
  updateApiPill();
  if (modalOpen) renderHowModal();
  const h = await pingHealth();
  health = h;
  pinging = false;
  updateApiPill();
  if (modalOpen) renderHowModal();
  updateQa();
}

async function boot(): Promise<void> {
  bootStatus.textContent = L('Waking the Worker…', 'بیدار کردن ورکر…');
  bootBar.style.width = '18%';
  await nextFrame();
  try {
    await Promise.race([document.fonts.ready, new Promise<void>((resolve) => window.setTimeout(resolve, 1000))]);
  } catch {
    /* system fonts fallback */
  }
  bootBar.style.width = '62%';
  bootStatus.textContent = L('Wiring the arcade…', 'سیم‌کشی آرکید…');
  await nextFrame();

  initTelegram({
    onBack: () => handleBack(),
    onViewport: () => window.dispatchEvent(new Event('resize')),
    header: '#F2ECDF',
  });

  renderHub();
  audio.setTheme('hub');
  audio.setPaused(false);
  currentRouteKey = '';
  updateQa();
  try {
    const membership = await checkMembership();
    if (membership?.required && !membership.member) showJoinGate(membership);
  } catch {
    /* membership check is optional; never block boot on network errors */
  }
  bootBar.style.width = '100%';
  bootStatus.textContent = L('Ready.', 'آماده.');
  await nextFrame();
  bootScreen.classList.add('done');
  window.setTimeout(() => bootScreen.classList.add('hidden'), 650);

  // Resolve the initial route (supports deep links such as #/play/kabob).
  handleRoute();
  void refreshHealth();

  console.info('%cMICRO ARCADE%c — 5 tiny games, 0 servers, 1 Worker. window.__MICRO_ARCADE__ exposes QA helpers.', 'color:#E95736;font-weight:800', 'color:#1F3A5F');
}

window.addEventListener('hashchange', handleRoute);
document.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && host) {
    // Host handles its own Escape; this is only a safety net when focus is outside the stage.
  }
});
document.addEventListener('visibilitychange', () => {
  // The host pauses active games when the tab is hidden.
});

boot().catch((err) => {
  console.error('[MICRO ARCADE] Boot failed:', err);
  bootStatus.textContent = 'MICRO ARCADE could not start. Reload the page or try a modern browser.';
});
