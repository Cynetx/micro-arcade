import { GAMES, verdictFor, type GameId, type GameMeta, type Localized } from './games';
import { fmtDate, fmtNumber, pick, t } from './i18n';
import { fetchLeaderboard, localRunInfo, submitScore, type LeaderScope, type LeaderboardResult, type RunInfo } from './api';
import type { ArcadeStore } from './store';
import type { ArcadeAudio } from './audio';
import { hapticImpact, hapticNotify, hapticSelect, openTelegramShare, setBackButton, setClosingConfirmation } from './telegram';
import type { GameContext, GameResult, HapticKind, MiniGame } from './types';
import { clamp } from './utils';
import { createGame } from '../games';

export interface HostOptions {
  store: ArcadeStore;
  audio: ArcadeAudio;
  defaultName: string;
  getRun: (id: GameId) => Promise<RunInfo>;
  onExit: () => void;
  onToggleSound: () => boolean;
}

type SheetKind = 'none' | 'pause' | 'result';

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

function sanitizeName(value: string): string {
  return value.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
}

function gameKey(code: string): boolean {
  return ['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Digit1', 'Digit2', 'Digit3', 'KeyJ', 'KeyK', 'KeyL'].includes(code);
}

export class GameHost {
  readonly meta: GameMeta;
  private root: HTMLElement;
  private opts: HostOptions;
  private page: HTMLElement | null = null;
  private canvas!: HTMLCanvasElement;
  private g!: CanvasRenderingContext2D;
  private sheetLayer!: HTMLElement;
  private sheetEl!: HTMLElement;
  private loadingEl!: HTMLElement;
  private loadingText!: HTMLElement;
  private toastEl!: HTMLElement;
  private titleSub!: HTMLElement;
  private soundBtn!: HTMLButtonElement;
  private pauseBtn!: HTMLButtonElement;

  private game: MiniGame | null = null;
  private gameCtx: GameContext | null = null;
  private run: RunInfo | null = null;
  private raf = 0;
  private resizeObs: ResizeObserver | null = null;
  private destroyed = false;

  private pixelW = 0;
  private pixelH = 0;
  private w = 900;
  private h = 1600;
  private time = 0;
  private lastT = 0;

  private loading = true;
  private pausedGame = false;
  private finished = false;
  private restarting = false;
  private sheet: SheetKind = 'none';

  private result: GameResult | null = null;
  private localBest = false;
  private prevBest = 0;

  // Leaderboard / submission state
  private scope: LeaderScope = 'daily';
  private boards: Partial<Record<LeaderScope, LeaderboardResult | null>> = {};
  private boardLoading: Partial<Record<LeaderScope, boolean>> = {};
  private submitted = false;
  private verified = false;
  private persisted = false;
  private submitBusy = false;
  private submitError = '';
  private submittedName = '';
  private serverRank: number | null = null;
  private nameValue = '';
  private resultOpenAt = 0;

  private toastTimer = 0;
  private slowTimer = 0;
  private countRaf = 0;
  private loadId = 0;

  constructor(root: HTMLElement, meta: GameMeta, opts: HostOptions) {
    this.root = root;
    this.meta = meta;
    this.opts = opts;
    this.nameValue = opts.store.data.player.name || opts.defaultName || '';
    this.build();
    this.bind();
    this.resize();
    this.showLoading(t('game.loading'));
    setBackButton(true);
    setClosingConfirmation(true);
    this.raf = requestAnimationFrame(this.tick);
    void this.loadRun();
  }

  // ── DOM ────────────────────────────────────────────────────────────────

  private build(): void {
    const m = this.meta;
    const p = m.palette;
    const lang = this.opts.store.data.settings.lang;
    const backIcon = lang === 'fa' ? '→' : '←';
    this.root.innerHTML = `
      <div class="game-page game-${m.id}" style="--g-bg:${p.bg};--g-side:${p.side};--g-side-ink:${p.sideInk};--g-card:${p.card};--g-ink:${p.cardInk};--g-accent:${p.accent};--g-accent-ink:${p.accentInk};--g-accent2:${p.accent2};--g-sheet:${p.sheet};--g-sheet-ink:${p.sheetInk};--g-number:${esc(m.num)}">
        <aside class="game-side" aria-hidden="true">
          <div class="side-top"><span>MICRO ARCADE</span><span>${esc(m.num)} / 05</span></div>
          <div class="side-mega">${esc(m.latin)}</div>
          <div class="side-bottom"><span class="side-dot"></span><span>${esc(pick(m.kind, lang))}</span><span class="side-sep">/</span><span>${esc(pick(m.tag, lang))}</span></div>
        </aside>
        <div class="game-stage" data-game="${m.id}">
          <div class="canvas-wrap"><canvas id="arcade-canvas" aria-label="${esc(pick(m.title, lang))}"></canvas></div>
          <div class="stage-top">
            <button type="button" class="stage-btn" data-act="back" aria-label="${esc(t('game.backAria'))}">${backIcon}</button>
            <div class="stage-title"><b>${esc(pick(m.title, lang))}</b><span data-ref="sub">${esc(t('game.daily'))}</span></div>
            <div class="stage-top-actions">
              <button type="button" class="stage-btn" data-act="sound" aria-label="${esc(t('game.soundAria'))}">♪</button>
              <button type="button" class="stage-btn" data-act="pause" aria-label="${esc(t('game.pauseAria'))}">Ⅱ</button>
            </div>
          </div>
          <div class="stage-loading" data-ref="loading">
            <div class="loader-card">
              <span class="loader-dot"></span><span data-ref="loadingText">${esc(t('game.loading'))}</span>
            </div>
          </div>
          <div class="stage-toast hidden" data-ref="toast"></div>
          <div class="sheet-layer hidden" data-ref="sheetLayer">
            <div class="sheet-backdrop"></div>
            <section class="sheet" data-ref="sheet" role="dialog" aria-modal="true"></section>
          </div>
        </div>
      </div>`;
    this.page = this.root.querySelector('.game-page');
    this.canvas = this.root.querySelector('#arcade-canvas') as HTMLCanvasElement;
    const g = this.canvas.getContext('2d', { alpha: false });
    if (!g) throw new Error('Canvas 2D is unavailable');
    this.g = g;
    this.sheetLayer = this.root.querySelector('[data-ref="sheetLayer"]') as HTMLElement;
    this.sheetEl = this.root.querySelector('[data-ref="sheet"]') as HTMLElement;
    this.loadingEl = this.root.querySelector('[data-ref="loading"]') as HTMLElement;
    this.loadingText = this.root.querySelector('[data-ref="loadingText"]') as HTMLElement;
    this.toastEl = this.root.querySelector('[data-ref="toast"]') as HTMLElement;
    this.titleSub = this.root.querySelector('[data-ref="sub"]') as HTMLElement;
    this.soundBtn = this.root.querySelector('[data-act="sound"]') as HTMLButtonElement;
    this.pauseBtn = this.root.querySelector('[data-act="pause"]') as HTMLButtonElement;
    this.updateSoundButton();
  }

  private updateSoundButton(): void {
    const muted = this.opts.audio.isMuted?.() ?? false;
    if (this.soundBtn) {
      this.soundBtn.textContent = muted ? '×' : '♪';
      this.soundBtn.classList.toggle('is-off', muted);
      this.soundBtn.setAttribute('aria-label', t('game.soundAria'));
    }
  }

  private bind(): void {
    this.page?.addEventListener('click', this.onPageClick);
    this.sheetEl.addEventListener('click', this.onSheetClick);
    this.sheetEl.addEventListener('input', this.onSheetInput);
    this.sheetEl.addEventListener('keydown', this.onSheetKeyDown);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('lostpointercapture', this.onPointerUp);
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    if (typeof ResizeObserver !== 'undefined') {
      const wrap = this.canvas.parentElement;
      if (wrap) {
        this.resizeObs = new ResizeObserver(() => this.resize());
        this.resizeObs.observe(wrap);
      }
    }
  }

  private onPageClick = (e: Event): void => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    this.opts.audio.ensure();
    if (act === 'back') {
      this.opts.audio.click();
      hapticSelect();
      this.opts.onExit();
    } else if (act === 'sound') {
      this.onToggleSound();
    } else if (act === 'pause') {
      this.requestPause();
    }
  };

  private onToggleSound(): void {
    this.opts.onToggleSound();
    this.updateSoundButton();
  }

  private onSheetClick = (e: Event): void => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    this.opts.audio.ensure();
    if (action === 'resume') this.resumeFromPause();
    else if (action === 'restart' || action === 'again') void this.restart();
    else if (action === 'quit' || action === 'home') this.opts.onExit();
    else if (action === 'submit') void this.submit();
    else if (action === 'share') void this.share();
    else if (action === 'toggle-sound') this.onToggleSound();
    else if (action === 'scope') {
      const scope = target.dataset.scope === 'all' ? 'all' : 'daily';
      if (scope === this.scope) return;
      this.scope = scope;
      this.opts.audio.click();
      hapticSelect();
      if (this.run?.online && this.boards[scope] === undefined) void this.loadBoard(scope);
      this.refreshBoard();
      this.updateTabs();
    }
  };

  private onSheetInput = (e: Event): void => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'rc-name') {
      this.nameValue = el.value.slice(0, 14);
      if (this.submitError) {
        this.submitError = '';
        this.refreshSubmitArea();
      }
    }
  };

  private onSheetKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Enter' && (e.target as HTMLElement).id === 'rc-name') {
      e.preventDefault();
      void this.submit();
    }
  };

  // ── Run lifecycle ──────────────────────────────────────────────────────

  private async loadRun(): Promise<void> {
    const id = ++this.loadId;
    window.clearTimeout(this.slowTimer);
    this.slowTimer = window.setTimeout(() => {
      if (!this.destroyed && this.loading) this.loadingText.textContent = t('game.loadingSlow');
    }, 1800);
    let run: RunInfo;
    try {
      run = await this.opts.getRun(this.meta.id);
    } catch {
      run = localRunInfo(this.meta.id);
    }
    if (this.destroyed || id !== this.loadId) return;
    window.clearTimeout(this.slowTimer);
    this.beginRun(run);
  }

  private beginRun(run: RunInfo): void {
    this.run = run;
    this.loading = false;
    this.loadingEl.classList.add('hidden');
    this.titleSub.textContent = `${t('game.daily')} · ${fmtDate(run.day)}`;
    this.resetRunState();
    this.spawnGame();
    this.lastT = performance.now() / 1000;
    this.time = 0;
    void this.opts.audio.ensure();
    this.opts.audio.setPaused(false);
    this.opts.audio.setTheme(this.meta.id);
  }

  private resetRunState(): void {
    this.finished = false;
    this.pausedGame = false;
    this.sheet = 'none';
    this.result = null;
    this.localBest = false;
    this.prevBest = 0;
    this.scope = 'daily';
    this.boards = {};
    this.boardLoading = {};
    this.submitted = false;
    this.verified = false;
    this.persisted = false;
    this.submitBusy = false;
    this.submitError = '';
    this.submittedName = '';
    this.serverRank = null;
    this.resultOpenAt = 0;
    this.countUpCancel();
    this.sheetLayer.classList.add('hidden');
    this.sheetLayer.classList.remove('visible');
    this.sheetEl.innerHTML = '';
    this.sheetEl.style.background = '';
    this.canvas.style.cursor = 'default';
    this.opts.audio.setBuzz(false);
    this.hideToast();
    this.nameValue = this.opts.store.data.player.name || this.opts.defaultName || '';
  }

  private spawnGame(): void {
    if (!this.run) return;
    const host = this;
    const ctx: GameContext = {
      canvas: this.canvas,
      g: this.g,
      get w() {
        return 900;
      },
      get h() {
        return host.h;
      },
      seed: this.run.seed,
      daily: true,
      audio: this.opts.audio,
      lang: () => this.opts.store.data.settings.lang,
      t: (en, fa) => (this.opts.store.data.settings.lang === 'fa' ? fa : en),
      haptic: (kind: HapticKind) => this.haptic(kind),
      finish: (result: GameResult) => this.finish(result),
      setCursor: (cursor: string) => {
        this.canvas.style.cursor = cursor;
      },
      reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
      gameId: this.meta.id,
    };
    this.gameCtx = ctx;
    this.game = createGame(this.meta.id, ctx);
    this.resize();
  }

  private haptic(kind: HapticKind): void {
    if (kind === 'success') hapticNotify('success');
    else if (kind === 'warning') hapticNotify('warning');
    else if (kind === 'error') hapticNotify('error');
    else hapticImpact(kind);
  }

  private async restart(): Promise<void> {
    if (this.restarting) return;
    this.restarting = true;
    this.loadId++;
    this.countUpCancel();
    this.opts.audio.click();
    this.pausedGame = false;
    this.finished = true;
    this.sheet = 'none';
    this.closeSheet();
    this.opts.audio.setPaused(false);
    this.opts.audio.setBuzz(false);
    this.showLoading(t('toast.replay'));
    let run: RunInfo;
    try {
      run = await this.opts.getRun(this.meta.id);
    } catch {
      run = localRunInfo(this.meta.id);
    }
    if (this.destroyed) return;
    this.restarting = false;
    this.beginRun(run);
  }

  private finish(result: GameResult): void {
    if (this.finished || !this.run) return;
    const score = Math.max(0, Math.min(999999, Math.round(result.score || 0)));
    this.result = { ...result, score };
    this.finished = true;
    this.sheet = 'result';
    this.pausedGame = false;
    this.resultOpenAt = performance.now();
    this.opts.audio.setBuzz(false);
    this.opts.audio.setPaused(false);
    this.opts.audio.setTheme(this.meta.id);
    this.canvas.style.cursor = 'default';
    const name = this.opts.store.data.player.name || this.opts.defaultName || '';
    const rec = this.opts.store.recordResult(this.meta.id, score, name, this.run.day);
    this.localBest = rec.isBest;
    this.prevBest = rec.prevBest;
    this.submitError = '';
    this.renderResultSheet();
    this.openSheet();
    this.opts.audio.success();
    hapticNotify('success');
    this.refreshBoard();
    this.updateTabs();
    if (this.run.online) void this.loadBoard('daily');
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.loadId++;
    cancelAnimationFrame(this.raf);
    this.countUpCancel();
    window.clearTimeout(this.toastTimer);
    window.clearTimeout(this.slowTimer);
    this.resizeObs?.disconnect();
    this.page?.removeEventListener('click', this.onPageClick);
    this.sheetEl?.removeEventListener('click', this.onSheetClick);
    this.sheetEl?.removeEventListener('input', this.onSheetInput);
    this.sheetEl?.removeEventListener('keydown', this.onSheetKeyDown);
    this.canvas?.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas?.removeEventListener('pointermove', this.onPointerMove);
    this.canvas?.removeEventListener('pointerup', this.onPointerUp);
    this.canvas?.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas?.removeEventListener('lostpointercapture', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    this.opts.audio.setBuzz(false);
    this.opts.audio.setPaused(false);
    this.opts.audio.setTheme(null);
    setClosingConfirmation(false);
    this.root.innerHTML = '';
  }

  handleTelegramBack(): void {
    if (this.sheet === 'pause') {
      this.resumeFromPause();
    } else if (this.sheet === 'result' || this.loading || this.restarting) {
      this.opts.onExit();
    } else if (this.sheet === 'none' && !this.finished) {
      this.requestPause();
    } else {
      this.opts.onExit();
    }
  }

  // ── QA helpers (exposed through window.__MICRO_ARCADE__ for automated tests) ──

  qaFinish(score?: number): void {
    if (!this.game || this.finished || this.loading) return;
    const g = this.game as MiniGame & { debugFinish?: (s?: number) => void };
    if (typeof g.debugFinish === 'function') g.debugFinish(score);
    else this.finish({ score: score ?? 100 });
  }

  /** QA helper: performs a perfect trim if the woolly game is currently in its cutting phase. */
  qaAutoShear(): boolean {
    const g = this.game as (MiniGame & { debugAutoShear?: () => boolean | void }) | null;
    if (g && typeof g.debugAutoShear === 'function') {
      return g.debugAutoShear() !== false;
    }
    return false;
  }

  qaState(): Record<string, unknown> {
    return {
      game: this.meta.id,
      loading: this.loading,
      finished: this.finished,
      paused: this.pausedGame,
      sheet: this.sheet,
      online: Boolean(this.run?.online),
      score: this.result?.score ?? null,
      scope: this.scope,
      submitted: this.submitted,
      verified: this.verified,
      persisted: this.persisted,
      view: { w: 900, h: Math.round(this.h) },
    };
  }

  // ── Pause / resume ─────────────────────────────────────────────────────

  requestPause(): void {
    if (this.loading || this.restarting || this.finished || this.pausedGame || this.sheet !== 'none') return;
    if (!this.game) return;
    this.pausedGame = true;
    this.sheet = 'pause';
    this.opts.audio.setPaused(true);
    this.opts.audio.setBuzz(false);
    this.renderPauseSheet();
    this.openSheet();
    hapticImpact('light');
  }

  private resumeFromPause(): void {
    if (this.sheet !== 'pause') return;
    this.pausedGame = false;
    this.sheet = 'none';
    this.closeSheet();
    this.opts.audio.setPaused(false);
    this.lastT = performance.now() / 1000;
    this.opts.audio.click();
    hapticImpact('light');
  }

  private renderPauseSheet(): void {
    const m = this.meta;
    const lang = this.opts.store.data.settings.lang;
    this.sheetEl.style.background = '';
    this.sheetEl.innerHTML = `
      <div class="sheet-inner pause-inner">
        <div class="sheet-topline"><span class="kicker">${esc(t('game.pausedKicker'))}</span><span class="sheet-num">${esc(m.num)} / 05</span></div>
        <h2 class="sheet-title">${esc(t('game.pausedTitle'))}</h2>
        <p class="sheet-sub">${esc(t('game.pausedSub'))}</p>
        <div class="pause-card">
          <div class="pause-game"><span class="pause-dot"></span>${esc(pick(m.title, lang))} · ${esc(pick(m.kind, lang))}</div>
          <p class="pause-howto">${esc(pick(m.howTo, lang))}</p>
          <div class="pause-controls"><span>${esc(pick(m.controls, lang))}</span></div>
        </div>
        <div class="sheet-actions three">
          <button type="button" class="abtn primary" data-action="resume">${esc(t('game.resume'))}</button>
          <button type="button" class="abtn ghost" data-action="restart">${esc(t('game.restart'))}</button>
          <button type="button" class="abtn ghost" data-action="quit">${esc(t('game.quit'))}</button>
        </div>
      </div>`;
  }

  private openSheet(): void {
    this.sheetLayer.classList.remove('hidden');
    window.requestAnimationFrame(() => this.sheetLayer.classList.add('visible'));
    this.hideToast();
  }

  private closeSheet(): void {
    this.sheetLayer.classList.remove('visible');
    this.sheetLayer.classList.add('hidden');
    this.sheetEl.innerHTML = '';
    this.sheetEl.style.background = '';
  }

  // ── Result sheet ───────────────────────────────────────────────────────

  private renderResultSheet(): void {
    const m = this.meta;
    const r = this.result!;
    const lang = this.opts.store.data.settings.lang;
    const verdict = verdictFor(m, r.score);
    const stats = r.stats ?? [];
    const chips = stats.map((s) => `<span class="stat-chip"><span>${esc(pick(s.label, lang))}</span><b>${esc(s.value)}</b></span>`).join('');
    const online = Boolean(this.run?.online);
    this.sheetEl.style.background = '';
    this.sheetEl.innerHTML = `
      <div class="sheet-inner result-inner">
        <div class="sheet-topline">
          <span class="kicker">${esc(t('result.kicker'))} · ${esc(pick(m.title, lang))}</span>
          <span class="sheet-num">${esc(m.num)} / 05</span>
        </div>
        <div class="result-head">
          <div class="result-verdict">
            <h2 class="sheet-title">${esc(pick(verdict.title, lang))}</h2>
            <p class="sheet-sub">${esc(pick(verdict.note, lang))}</p>
          </div>
          <div class="result-score">
            <span>${esc(t('result.score'))}</span>
            <b data-ref="score">0</b>
            ${this.localBest ? `<em class="new-best">${esc(t('result.newBest'))}</em>` : `<em class="prev-best">${esc(t('result.best'))} ${fmtNumber(this.prevBest, lang)}</em>`}
          </div>
        </div>
        ${chips ? `<div class="result-chips">${chips}</div>` : ''}
        <div class="result-badge-row">
          <span class="run-badge" data-ref="badge"></span>
          <span class="result-day">${esc(fmtDate(this.run?.day ?? '', lang))}</span>
        </div>
        <div class="result-board">
          <div class="board-head">
            <h3>${esc(t('result.leaderboard'))}</h3>
            <div class="board-tabs" data-ref="tabs">
              <button type="button" data-action="scope" data-scope="daily" class="tab">${esc(t('result.today'))}</button>
              <button type="button" data-action="scope" data-scope="all" class="tab">${esc(t('result.allTime'))}</button>
            </div>
          </div>
          <div class="board-list" data-ref="boardList"></div>
        </div>
        <div class="submit-row" data-ref="submitRow">
          <input id="rc-name" class="name-input" type="text" maxlength="14" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(t('result.namePlaceholder'))}" aria-label="${esc(t('result.nameAria'))}" value="${esc(this.nameValue)}" />
          <button type="button" class="abtn small dark" data-action="submit" data-ref="submitBtn">${esc(t('result.submit'))}</button>
        </div>
        <div class="submit-status" data-ref="submitStatus"></div>
        <div class="sheet-actions result-actions">
          <button type="button" class="abtn primary" data-action="again">${esc(t('result.playAgain'))}</button>
          <button type="button" class="abtn ghost" data-action="share">${esc(t('result.share'))}</button>
        </div>
        <button type="button" class="sheet-home" data-action="home">${lang === 'fa' ? '→' : '←'} ${esc(t('result.home'))}</button>
      </div>`;
    // Animated score count-up.
    const scoreEl = this.sheetEl.querySelector<HTMLElement>('[data-ref="score"]');
    if (scoreEl) this.animateScore(scoreEl, r.score);
    this.refreshResultDynamic();
    this.updateTabs();
  }

  private animateScore(el: HTMLElement, score: number): void {
    this.countUpCancel();
    const lang = this.opts.store.data.settings.lang;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      el.textContent = fmtNumber(score, lang);
      return;
    }
    const start = performance.now();
    const dur = 700;
    const step = (now: number) => {
      const k = clamp((now - start) / dur, 0, 1);
      const eased = 1 - Math.pow(1 - k, 3);
      el.textContent = fmtNumber(Math.round(score * eased), lang);
      if (k < 1) this.countRaf = requestAnimationFrame(step);
    };
    this.countRaf = requestAnimationFrame(step);
  }

  private countUpCancel(): void {
    if (this.countRaf) cancelAnimationFrame(this.countRaf);
    this.countRaf = 0;
  }

  private refreshResultDynamic(): void {
    if (this.sheet !== 'result' || !this.result) return;
    this.refreshSubmitArea();
    this.refreshBoard();
    this.updateTabs();
  }

  private refreshSubmitArea(): void {
    const badge = this.sheetEl.querySelector<HTMLElement>('[data-ref="badge"]');
    const status = this.sheetEl.querySelector<HTMLElement>('[data-ref="submitStatus"]');
    const btn = this.sheetEl.querySelector<HTMLButtonElement>('[data-ref="submitBtn"]');
    const input = this.sheetEl.querySelector<HTMLInputElement>('#rc-name');
    const online = Boolean(this.run?.online && this.run.token);
    if (badge) {
      if (this.verified && this.persisted) {
        badge.textContent = `◆ ${t('result.verified')}`;
        badge.className = 'run-badge verified';
      } else if (this.verified) {
        badge.textContent = `◆ ${t('result.verified')}`;
        badge.className = 'run-badge preview';
      } else {
        badge.textContent = `○ ${t('result.localRun')}`;
        badge.className = 'run-badge local';
      }
    }
    if (input) {
      input.disabled = !online || this.submitted || this.submitBusy;
    }
    if (btn) {
      if (!online) {
        btn.disabled = true;
        btn.textContent = t('result.localRun');
      } else if (this.submitted) {
        btn.disabled = true;
        btn.textContent = this.persisted ? '✓' : '✓';
      } else {
        btn.disabled = this.submitBusy;
        btn.textContent = this.submitBusy ? '…' : t('result.submit');
      }
    }
    if (status) {
      let msg = '';
      let cls = 'submit-status';
      if (this.submitBusy) {
        msg = t('result.submitting');
        cls += ' busy';
      } else if (this.submitError) {
        msg = this.submitError;
        cls += ' error';
      } else if (this.submitted && this.persisted) {
        const rank = this.serverRank ?? 1;
        msg = t('result.saved', { rank: this.opts.store.data.settings.lang === 'fa' ? fmtNumber(rank) : String(rank) });
        cls += ' ok';
      } else if (this.submitted && this.verified) {
        msg = t('result.demoVerified');
        cls += ' warn';
      } else if (!online) {
        msg = t('result.localOnly');
      }
      status.textContent = msg;
      status.className = cls;
    }
  }

  private updateTabs(): void {
    const tabs = this.sheetEl.querySelector<HTMLElement>('[data-ref="tabs"]');
    if (!tabs) return;
    tabs.classList.toggle('hidden', !this.run?.online);
    tabs.querySelectorAll<HTMLButtonElement>('.tab').forEach((b) => b.classList.toggle('active', b.dataset.scope === this.scope));
  }

  private async loadBoard(scope: LeaderScope): Promise<void> {
    if (!this.run?.online) return;
    if (this.boardLoading[scope]) return;
    this.boardLoading[scope] = true;
    this.refreshBoard();
    const res = await fetchLeaderboard(this.meta.id, scope);
    if (this.destroyed) return;
    this.boardLoading[scope] = false;
    this.boards[scope] = res;
    this.refreshBoard();
  }

  private refreshBoard(): void {
    const listEl = this.sheetEl.querySelector<HTMLElement>('[data-ref="boardList"]');
    if (!listEl) return;
    const lang = this.opts.store.data.settings.lang;
    const online = Boolean(this.run?.online);
    if (!online) {
      listEl.innerHTML = this.localBoardHtml(lang) + `<div class="board-note">${esc(t('result.preview'))}</div>`;
      return;
    }
    if (this.boardLoading[this.scope]) {
      listEl.innerHTML = `<div class="board-loading"><span class="spinner-dot"></span>${esc(t('result.loading'))}</div>`;
      return;
    }
    const board = this.boards[this.scope];
    if (board === undefined) {
      listEl.innerHTML = `<div class="board-loading"><span class="spinner-dot"></span>${esc(t('result.loading'))}</div>`;
      return;
    }
    if (board === null) {
      listEl.innerHTML = this.localBoardHtml(lang) + `<div class="board-note">${esc(t('result.preview'))}</div>`;
      return;
    }
    if (board.source !== 'd1') {
      listEl.innerHTML = this.localBoardHtml(lang) + `<div class="board-note">${esc(t('result.preview'))}</div>`;
      return;
    }
    if (board.entries.length === 0) {
      listEl.innerHTML = `<div class="board-empty">${esc(t(this.scope === 'daily' ? 'result.emptyOnline' : 'result.emptyAll'))}</div>`;
      return;
    }
    const me = this.submittedName.trim().toLowerCase();
    listEl.innerHTML = board.entries
      .slice(0, 8)
      .map((e) => {
        const you = Boolean(me && e.player.trim().toLowerCase() === me);
        const rank = lang === 'fa' ? fmtNumber(e.rank, lang) : String(e.rank);
        return `<div class="board-row${e.rank === 1 ? ' first' : ''}${you ? ' you' : ''}">
          <span class="board-rank">${esc(rank)}</span>
          <span class="board-name">${esc(e.player)}${you ? `<em>${esc(t('result.you'))}</em>` : ''}</span>
          <span class="board-score">${fmtNumber(e.score, lang)}</span>
        </div>`;
      })
      .join('');
  }

  private localBoardHtml(lang: 'en' | 'fa'): string {
    const list = this.opts.store.localScores(this.meta.id).slice(0, 6);
    if (list.length === 0) return `<div class="board-empty">${esc(t('result.offlineEmpty'))}</div>`;
    return (
      `<div class="board-caption">${esc(t('result.localBoard'))}</div>` +
      list
        .map((e, i) => {
          const rank = lang === 'fa' ? fmtNumber(i + 1, lang) : String(i + 1);
          return `<div class="board-row${i === 0 ? ' first' : ''}">
            <span class="board-rank">${esc(rank)}</span>
            <span class="board-name">${esc(e.name)}</span>
            <span class="board-score">${fmtNumber(e.score, lang)}</span>
          </div>`;
        })
        .join('')
    );
  }

  private async submit(): Promise<void> {
    if (!this.result || this.submitted || this.submitBusy) return;
    if (!this.run?.online || !this.run.token) return;
    const name = sanitizeName(this.nameValue);
    if (!name) {
      this.submitError = t('result.badName');
      this.refreshSubmitArea();
      return;
    }
    this.nameValue = name;
    this.opts.store.setPlayerName(name);
    const input = this.sheetEl.querySelector<HTMLInputElement>('#rc-name');
    if (input) input.value = name;
    this.submitBusy = true;
    this.submitError = '';
    this.refreshSubmitArea();
    this.opts.audio.click();
    const res = await submitScore({
      game: this.meta.id,
      score: this.result.score,
      token: this.run.token,
      name,
      meta: this.result.meta ?? {},
    });
    if (this.destroyed) return;
    this.submitBusy = false;
    if (res.ok) {
      this.submitted = true;
      this.verified = Boolean(res.verified);
      this.persisted = Boolean(res.persisted);
      this.serverRank = res.rank ?? null;
      this.submittedName = name;
      this.opts.store.setPlayerName(name);
      this.opts.audio.bell(880, 0.06);
      this.haptic('success');
      if (this.persisted) {
        this.boards = {};
        void this.loadBoard('daily');
      }
      this.refreshSubmitArea();
      this.refreshBoard();
    } else if (res.error === 'run_used') {
      this.submitted = true;
      this.verified = false;
      this.submitError = t('result.runUsed');
      this.refreshSubmitArea();
    } else {
      this.submitError = t('result.submitFailed');
      this.refreshSubmitArea();
    }
  }

  private async share(): Promise<void> {
    if (!this.result) return;
    const lang = this.opts.store.data.settings.lang;
    const score = fmtNumber(this.result.score, lang);
    const game = pick(this.meta.title, lang);
    const text = t('result.shareText', { score, game });
    const url = `${location.origin}${location.pathname}#/play/${this.meta.id}`;
    this.opts.audio.click();
    if (openTelegramShare(url, text)) {
      this.haptic('light');
      return;
    }
    try {
      if (navigator.share) {
        await navigator.share({ title: `${this.meta.latin} — MICRO ARCADE`, text, url });
        this.haptic('light');
        return;
      }
    } catch {
      /* user cancelled or unsupported — try clipboard */
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      this.showToast(t('result.copied'));
      this.haptic('light');
    } catch {
      this.showToast(`${text} ${url}`, 3600);
    }
  }

  // ── Loading / toast ────────────────────────────────────────────────────

  private showLoading(text: string): void {
    this.loading = true;
    this.loadingEl.classList.remove('hidden');
    this.loadingText.textContent = text;
  }

  private hideToast(): void {
    window.clearTimeout(this.toastTimer);
    this.toastEl.classList.add('hidden');
  }

  private showToast(msg: string, duration = 1900): void {
    window.clearTimeout(this.toastTimer);
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.add('hidden'), duration);
  }

  // ── Main loop ──────────────────────────────────────────────────────────

  private tick = (nowMs: number): void => {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.tick);
    if (this.loading || this.finished || this.pausedGame || !this.game) return;
    const now = nowMs / 1000;
    let dt = now - this.lastT;
    if (!Number.isFinite(dt) || dt < 0) dt = 0.016;
    dt = Math.min(0.05, dt);
    this.lastT = now;
    this.time += dt;
    this.drawFrame(dt);
  };

  private drawFrame(dt: number): void {
    if (!this.game) return;
    const s = this.pixelW / 900;
    const g = this.g;
    g.setTransform(s, 0, 0, s, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.save();
    this.game.frame(dt, this.time);
    g.restore();
  }

  private onVisibility = (): void => {
    if (document.hidden) this.requestPause();
  };

  private onResize = (): void => {
    this.resize();
  };

  private resize(): void {
    if (this.destroyed) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    let pw = Math.round(rect.width * dpr);
    let ph = Math.round(rect.height * dpr);
    const maxPixels = 2_600_000;
    if (pw * ph > maxPixels) {
      const k = Math.sqrt(maxPixels / (pw * ph));
      pw = Math.round(pw * k);
      ph = Math.round(ph * k);
    }
    const vh = (900 * rect.height) / rect.width;
    const changed = pw !== this.pixelW || ph !== this.pixelH || Math.abs(vh - this.h) > 0.5;
    this.pixelW = pw;
    this.pixelH = ph;
    this.h = vh;
    if (!changed) return;
    this.canvas.width = Math.max(1, pw);
    this.canvas.height = Math.max(1, ph);
    this.game?.resize?.();
    // If the game is frozen behind a sheet, repaint the final frame at the new size.
    if (this.game && (this.finished || this.pausedGame)) this.drawFrame(0);
  }

  // ── Pointer & keyboard forwarding ──────────────────────────────────────

  private canPlay(): boolean {
    return Boolean(this.game && !this.loading && !this.restarting && !this.pausedGame && !this.finished && this.sheet === 'none');
  }

  private toVirtual(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const k = 900 / Math.max(1, rect.width);
    return { x: (e.clientX - rect.left) * k, y: (e.clientY - rect.top) * k };
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.canPlay()) return;
    e.preventDefault();
    void this.opts.audio.ensure();
    const p = this.toVirtual(e);
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    this.game!.pointerDown(p.x, p.y, e.pointerId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.canPlay()) return;
    const p = this.toVirtual(e);
    this.game!.pointerMove(p.x, p.y, e.pointerId);
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.game) return;
    const p = this.toVirtual(e);
    this.game.pointerUp(p.x, p.y, e.pointerId);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    const typing = Boolean(target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (e.repeat) return;
      if (this.sheet === 'pause') {
        e.preventDefault();
        this.resumeFromPause();
      } else if (this.sheet === 'result') {
        if (e.code === 'Escape') {
          e.preventDefault();
          this.opts.onExit();
        }
      } else if (this.canPlay()) {
        e.preventDefault();
        this.requestPause();
      }
      return;
    }
    if (this.sheet === 'pause') {
      if (!typing && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.resumeFromPause();
      }
      return;
    }
    if (this.sheet === 'result') {
      const active = document.activeElement as HTMLElement | null;
      const onControl = Boolean(active && (active.tagName === 'INPUT' || active.tagName === 'BUTTON' || active.tagName === 'TEXTAREA'));
      if (!onControl && !e.repeat && (e.code === 'Space' || e.code === 'Enter') && performance.now() - this.resultOpenAt > 650) {
        e.preventDefault();
        void this.restart();
      }
      return;
    }
    if (!this.canPlay() || typing) return;
    if (gameKey(e.code)) e.preventDefault();
    if (!e.repeat) void this.opts.audio.ensure();
    this.game!.keyDown(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (this.game && !this.finished) this.game.keyUp?.(e.code);
  };
}

// Keep TypeScript aware of the imported GAMES table for tree-shaking reference in dev tools.
void GAMES;
