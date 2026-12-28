import type { GameContext, GameResult, MiniGame } from '../core/types';
import {clamp, damp, easeOutBack, easeOutCubic, FONT_BODY, FONT_DISPLAY, FONT_MONO, lerp, mulberry32, rr, starPath, TAU} from '../core/utils';
import { fmtNumber } from '../core/i18n';

const W = 900;
const INK = '#1D2946';
const PAPER = '#F3E7CF';
const VERMILION = '#E95736';
const INDIGO = '#1F3A5F';
const GOLD = '#F4C95D';
const CYCLE = 0.84;
const WINDOW = 0.72;

interface Rikishi {
  name: string;
  sub: [string, string];
  skin: string;
  belt: string;
  accent: string;
  r: number;
  pressure: number;
  shove: number;
  interval: number;
  windup: number;
}

const ROSTER: Rikishi[] = [
  { name: 'MOCHI', sub: ['Rookie', 'تازه‌کار'], skin: '#F8D3B0', belt: '#2F7D62', accent: '#2F7D62', r: 92, pressure: 0.055, shove: 0.15, interval: 2.8, windup: 0.62 },
  { name: 'DAIKON', sub: ['Radish Bruiser', 'هویج‌غول'], skin: '#FFF0D8', belt: '#3F7FD0', accent: '#3F7FD0', r: 98, pressure: 0.075, shove: 0.18, interval: 2.6, windup: 0.58 },
  { name: 'WASABI', sub: ['Hot Head', 'تندوتیز'], skin: '#B9DD9A', belt: '#E95736', accent: '#E95736', r: 100, pressure: 0.09, shove: 0.2, interval: 2.2, windup: 0.52 },
  { name: 'TAIKO', sub: ['Drum Lord', 'شاه طبل'], skin: '#D9A06B', belt: '#F4C95D', accent: '#F4C95D', r: 110, pressure: 0.115, shove: 0.23, interval: 2.0, windup: 0.5 },
  { name: 'THUNDER', sub: ['Grand Yokozuna', 'یوکوزونای رعد'], skin: '#E8B48A', belt: '#F4C95D', accent: '#E95736', r: 118, pressure: 0.135, shove: 0.26, interval: 1.75, windup: 0.46 },
];

const PLAYER = { skin: '#F7C9A3', belt: '#2F7D62', accent: '#F4C95D', r: 100 };

type Phase = 'intro' | 'fight' | 'win' | 'break' | 'gameover' | 'champion';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  kind: 'dot' | 'star' | 'salt' | 'confetti';
  rot: number;
  vr: number;
  gravity: number;
}

interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
  dur: number;
  size: number;
}

interface DustRing {
  x: number;
  y: number;
  t: number;
  max: number;
  r0: number;
  r1: number;
  color: string;
}

export class SumoGame implements MiniGame {
  private ctx: GameContext;
  private g: CanvasRenderingContext2D;
  private rng: () => number;

  private H = 1600;
  private cx = 450;
  private cy = 920;
  private feetY = 980;
  private ringRx = 352;
  private ringRy = 188;
  private pushY = 1160;
  private trackY = 1280;

  private rosterIndex = 0;
  private phase: Phase = 'intro';
  private phaseT = 0;
  private introDur = 1.0;

  private pos = 0; // -1 player is pushed out, +1 opponent is pushed out
  private lives = 3;
  private score = 0;
  private beaten = 0;
  private bestCombo = 0;
  private perfects = 0;
  private perfectRun = 0; // consecutive beats with a perfect tap
  private rhythmCombo = 0; // 0..6

  private beatT = 0;
  private beatUsed = false;
  private windowPlayed = false;
  private beatCount = 0;

  private shoveTimer = 1.5;
  private windupT = 0;
  private oppLunge = 0;
  private oppHurt = 0;
  private playerLunge = 0;
  private playerHurt = 0;
  private playerFly = 0;
  private oppFly = 0;
  private shake = 0;
  private flash = 0;
  private goldFlash = 0;
  private time = 0;
  private ended = false;
  private autoPilot = false;
  private autoQueued = false;

  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private dusts: DustRing[] = [];

  private bgCanvas: HTMLCanvasElement | null = null;
  private bgH = 0;

  constructor(ctx: GameContext) {
    this.ctx = ctx;
    this.g = ctx.g;
    this.rng = mulberry32(ctx.seed ^ 0x53554d4f);
    this.layout();
    this.beginBout();
  }

  // ── Setup / layout ─────────────────────────────────────────────────────

  private layout(): void {
    this.H = this.ctx.h;
    this.cy = 170 + (this.H - 170) * 0.53;
    this.feetY = this.cy + 54;
    this.ringRx = 352;
    this.ringRy = 188;
    this.pushY = this.cy + this.ringRy + 68;
    this.trackY = this.pushY + 114;
  }

  private get opp(): Rikishi {
    return ROSTER[this.rosterIndex];
  }

  resize(): void {
    this.layout();
  }

  private beginBout(withIntro = true): void {
    this.phase = withIntro ? 'intro' : 'fight';
    this.phaseT = 0;
    this.introDur = withIntro ? 1.05 : 0.45;
    this.pos = 0;
    this.beatT = 0;
    this.beatUsed = false;
    this.windowPlayed = false;
    this.rhythmCombo = 0;
    this.perfectRun = 0;
    this.windupT = 0;
    this.oppLunge = 0;
    this.oppHurt = 0;
    this.playerLunge = 0;
    this.playerHurt = 0;
    this.playerFly = 0;
    this.oppFly = 0;
    this.shoveTimer = this.opp.interval * 0.55;
    this.autoQueued = false;
    this.dusts.push({ x: 450, y: this.feetY + 8, t: 0, max: 0.6, r0: 40, r1: 360, color: 'rgba(255,255,255,0.75)' });
    this.ctx.audio.thud(0.8);
    this.ctx.audio.tone(720, 0.08, { type: 'triangle', vol: 0.045 });
    this.tossSalt();
  }

  private tossSalt(): void {
    const px = 450 - 152;
    const py = this.feetY - 130;
    for (let i = 0; i < 34; i++) {
      const a = -Math.PI / 2 + (this.rng() - 0.5) * 1.4;
      const sp = 160 + this.rng() * 260;
      this.particles.push({
        x: px + (this.rng() - 0.5) * 30,
        y: py + (this.rng() - 0.5) * 20,
        vx: Math.cos(a) * sp + 80,
        vy: Math.sin(a) * sp,
        life: 0.6 + this.rng() * 0.4,
        max: 1.0,
        size: 3 + this.rng() * 5,
        color: '#FFFFFF',
        kind: 'salt',
        rot: this.rng() * TAU,
        vr: (this.rng() - 0.5) * 8,
        gravity: 520,
      });
    }
  }

  // ── Input ──────────────────────────────────────────────────────────────

  pointerDown(): void {
    this.autoPilot = false;
    this.tap();
  }

  pointerMove(): void {
    /* nothing */
  }

  pointerUp(): void {
    /* nothing */
  }

  keyDown(code: string): void {
    if (code === 'KeyB') {
      this.autoPilot = !this.autoPilot;
      return;
    }
    if (code === 'Space' || code === 'Enter' || code === 'ArrowUp' || code === 'KeyW' || code === 'KeyJ' || code === 'KeyK') {
      this.tap();
    }
  }

  debugFinish(score?: number): void {
    if (score !== undefined) this.score = Math.max(0, Math.round(score));
    this.finish(false);
  }

  private tap(): void {
    if (this.phase !== 'fight' || this.ended) return;
    const cyclePos = this.beatT / CYCLE;
    if (cyclePos >= WINDOW && !this.beatUsed) {
      this.perfectTap();
    } else if (this.beatUsed) {
      this.followUpTap();
    } else {
      this.earlyTap();
    }
  }

  private pushPosition(delta: number): void {
    this.pos = clamp(this.pos + delta, -1.15, 1.15);
  }

  private perfectTap(): void {
    this.beatUsed = true;
    const comboBefore = this.rhythmCombo;
    this.rhythmCombo = Math.min(6, this.rhythmCombo + 1);
    this.perfectRun++;
    this.bestCombo = Math.max(this.bestCombo, this.rhythmCombo);
    this.perfects++;
    const impulse = 0.24 * (1 + Math.min(0.45, comboBefore * 0.075));
    this.pushPosition(impulse);
    const pts = 25 + comboBefore * 4 + Math.min(30, this.perfectRun * 2);
    this.score += pts;
    this.playerLunge = 1;
    this.goldFlash = 1;
    this.shake = Math.max(this.shake, 6 + Math.min(10, this.rhythmCombo * 1.4));
    const px = 450 - 152 + this.pos * 70;
    this.floaters.push({
      x: px + 90,
      y: this.feetY - 260 - Math.min(60, this.rhythmCombo * 8),
      text: this.rhythmCombo >= 4 ? `DOKKOI! +${pts}` : `DOKKOI +${pts}`,
      color: this.rhythmCombo >= 4 ? '#FFE36E' : '#FFF8E6',
      t: 0,
      dur: 0.75,
      size: 30 + Math.min(16, comboBefore * 2.5),
    });
    const fa = this.ctx.lang() === 'fa';
    this.floaters.push({
      x: px + 4,
      y: this.feetY - 302 - Math.min(60, this.rhythmCombo * 8),
      text: fa ? `ضرب ×${fmtNumber(this.rhythmCombo, 'fa')}` : `BEAT ×${this.rhythmCombo}`,
      color: GOLD,
      t: 0,
      dur: 0.68,
      size: 22,
    });
    this.ctx.audio.thud(1 + this.rhythmCombo * 0.04);
    this.ctx.audio.tone(1040 + comboBefore * 55, 0.06, { type: 'triangle', vol: 0.065 });
    this.ctx.audio.noise(0.05, { vol: 0.035, type: 'bandpass', freq: 2200, q: 1.1 });
    this.ctx.haptic(comboBefore >= 3 ? 'medium' : 'light');
    this.spawnImpact(px + 130, this.feetY - 130, GOLD, 10);
    this.dusts.push({ x: px + 110, y: this.feetY + 8, t: 0, max: 0.4, r0: 16, r1: 110, color: 'rgba(244,201,93,0.85)' });
  }

  private followUpTap(): void {
    this.pushPosition(0.038);
    this.score += 3;
    this.playerLunge = Math.max(this.playerLunge, 0.45);
    this.shake = Math.max(this.shake, 1.5);
    this.ctx.audio.tone(330, 0.05, { type: 'triangle', vol: 0.04, to: 220 });
    this.ctx.haptic('light');
  }

  private earlyTap(): void {
    this.pushPosition(0.036);
    if (this.rhythmCombo > 0) {
      this.floaters.push({
        x: 450 - 152 + this.pos * 70 + 10,
        y: this.feetY - 285,
        text: this.ctx.lang() === 'fa' ? 'زود!' : 'TOO EARLY',
        color: '#FFB59E',
        t: 0,
        dur: 0.55,
        size: 24,
      });
    }
    this.rhythmCombo = 0;
    this.perfectRun = 0;
    this.playerLunge = Math.max(this.playerLunge, 0.35);
    this.ctx.audio.tone(190, 0.08, { type: 'triangle', vol: 0.04, to: 150 });
    this.ctx.audio.noise(0.05, { vol: 0.03, type: 'lowpass', freq: 500 });
  }

  // ── Update ─────────────────────────────────────────────────────────────

  private update(dt: number): void {
    if (this.ended) return;
    this.time += dt;
    this.phaseT += dt;
    this.shake *= Math.exp(-dt * 8.5);
    this.flash = Math.max(0, this.flash - dt * 2.6);
    this.goldFlash = Math.max(0, this.goldFlash - dt * 3.2);
    this.oppLunge = Math.max(0, this.oppLunge - dt * 4.5);
    this.oppHurt = Math.max(0, this.oppHurt - dt * 3.2);
    this.playerLunge = Math.max(0, this.playerLunge - dt * 5.5);
    this.playerHurt = Math.max(0, this.playerHurt - dt * 2.5);
    this.updateEffects(dt);
    for (const d of this.dusts) d.t += dt;
    this.dusts = this.dusts.filter((d) => d.t < d.max);
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter((f) => f.t < f.dur);

    if (this.phase === 'intro') {
      if (this.phaseT >= this.introDur) {
        this.phase = 'fight';
        this.phaseT = 0;
        this.beatT = 0;
        this.beatUsed = false;
        this.windowPlayed = false;
        this.ctx.audio.tone(880, 0.1, { type: 'triangle', vol: 0.06 });
      }
      return;
    }

    if (this.phase === 'win') {
      this.oppFly = easeOutCubic(clamp(this.phaseT / 0.85, 0, 1));
      if (this.phaseT >= 1.25) {
        if (this.rosterIndex + 1 < ROSTER.length) {
          this.rosterIndex++;
          this.beginBout();
        } else {
          this.beaten = ROSTER.length;
          this.phase = 'champion';
          this.phaseT = 0;
          const bonus = 250 + this.lives * 75;
          this.score += bonus;
          this.ctx.audio.success();
          this.ctx.audio.bell(1174.66, 0.08, 0.12);
          this.ctx.haptic('success');
          this.spawnConfetti(456, this.feetY - 260, 80);
        }
      }
      return;
    }

    if (this.phase === 'break') {
      if (this.phaseT >= 1.15) {
        this.beginBout(true);
      }
      return;
    }

    if (this.phase === 'gameover') {
      if (this.phaseT >= 1.45) this.finish(false);
      return;
    }

    if (this.phase === 'champion') {
      if (this.phaseT >= 1.8) this.finish(true);
      return;
    }

    // ── Fight ──
    const o = this.opp;
    // Beat clock
    this.beatT += dt;
    if (this.beatT >= CYCLE) {
      this.beatT -= CYCLE;
      this.beatUsed = false;
      this.windowPlayed = false;
      this.beatCount++;
      // soft taiko pulse on the beat
      this.ctx.audio.tone(92, 0.12, { type: 'sine', vol: 0.06, to: 48 });
      if (this.autoPilot) this.autoQueued = true;
    }
    const cyclePos = this.beatT / CYCLE;
    if (cyclePos >= WINDOW && !this.windowPlayed) {
      this.windowPlayed = true;
      if (this.phase === 'fight') this.ctx.audio.tone(1180, 0.045, { type: 'triangle', vol: 0.03 });
    }
    if (this.autoPilot && this.autoQueued && cyclePos >= WINDOW + 0.02 && !this.beatUsed) {
      this.autoQueued = false;
      this.perfectTap();
    }

    // Opponent pushes continuously
    this.pushPosition(-o.pressure * dt);

    // Telegraphed shove
    if (this.windupT > 0) {
      this.windupT -= dt;
      if (this.windupT <= 0) {
        this.windupT = 0;
        this.oppLunge = 1;
        this.pushPosition(-o.shove);
        this.shake = Math.max(this.shake, 13);
        this.flash = Math.max(this.flash, 0.35);
        this.oppHurt = 0;
        this.ctx.audio.thud(0.72);
        this.ctx.audio.noise(0.18, { vol: 0.08, type: 'bandpass', freq: 420, toFreq: 180, q: 0.8 });
        this.ctx.haptic('warning');
        const ox = 450 + 152 + this.pos * 170;
        this.spawnImpact(ox - 110, this.feetY - 130, '#FF8A6A', 12);
        this.dusts.push({ x: ox - 90, y: this.feetY + 8, t: 0, max: 0.45, r0: 20, r1: 130, color: 'rgba(233,87,54,0.8)' });
        this.shoveTimer = o.interval * (0.92 + this.rng() * 0.16);
      }
    } else {
      this.shoveTimer -= dt;
      if (this.shoveTimer <= 0) {
        this.windupT = o.windup;
        this.ctx.audio.tone(220, o.windup, { type: 'sawtooth', vol: 0.035, to: 480 });
      }
    }

    // Outcome checks
    if (this.pos >= 1) {
      this.pos = 1;
      this.phase = 'win';
      this.phaseT = 0;
      this.oppFly = 0;
      this.windupT = 0;
      this.beaten = Math.max(this.beaten, this.rosterIndex + 1);
      const bonus = 100 * (this.rosterIndex + 1);
      this.score += bonus;
      this.shake = Math.max(this.shake, 10);
      this.ctx.audio.thud(0.9);
      this.ctx.audio.noise(0.18, { vol: 0.07, type: 'bandpass', freq: 500, toFreq: 190 });
      this.ctx.haptic('success');
      this.ctx.audio.tone(660, 0.22, { type: 'triangle', vol: 0.07, delay: 0.05 });
      this.ctx.audio.tone(880, 0.28, { type: 'triangle', vol: 0.07, delay: 0.14 });
      const ox = 450 + 152 + 170;
      this.floaters.push({
        x: 610,
        y: this.feetY - 330,
        text: this.ctx.lang() === 'fa' ? `برد! +${fmtNumber(bonus, 'fa')}` : `WIN! +${bonus}`,
        color: GOLD,
        t: 0,
        dur: 1.15,
        size: 48,
      });
      this.spawnConfetti(600, this.feetY - 220, 40);
      this.hidePlayerSalt();
    } else if (this.pos <= -1) {
      this.pos = -1;
      this.lives--;
      this.playerFly = 0;
      this.ctx.audio.fail();
      this.ctx.audio.thud(0.7);
      this.ctx.haptic('error');
      this.shake = Math.max(this.shake, 16);
      this.flash = Math.max(this.flash, 0.6);
      this.floaters.push({
        x: 300,
        y: this.feetY - 330,
        text: this.lives > 0 ? (this.ctx.lang() === 'fa' ? 'بیرون پریدی!' : 'OUT!') : this.ctx.lang() === 'fa' ? 'تمام شد!' : 'DOWN!',
        color: '#FFB59E',
        t: 0,
        dur: 1.1,
        size: 46,
      });
      this.windupT = 0;
      if (this.lives <= 0) {
        this.phase = 'gameover';
        this.phaseT = 0;
      } else {
        this.phase = 'break';
        this.phaseT = 0;
      }
      this.spawnConfetti(280, this.feetY - 160, 18, ['#FFB59E', '#F4C95D', '#FFFFFF', '#1F3A5F']);
    }
  }

  private hidePlayerSalt(): void {
    /* placeholder hook for sound/particles symmetry */
  }

  private finish(champion: boolean): void {
    if (this.ended) return;
    this.ended = true;
    const fa = this.ctx.lang() === 'fa';
    const stats: Array<{ label: { en: string; fa: string }; value: string }> = [
      { label: { en: 'Rikishi beaten', fa: 'حریفان شکست‌خورده' }, value: `${fmtNumber(Math.min(5, this.beaten), fa ? 'fa' : 'en')} / ${fa ? '۵' : '5'}` },
      { label: { en: 'Best beat streak', fa: 'بهترین زنجیره ضرب' }, value: `×${fmtNumber(Math.max(1, this.bestCombo), fa ? 'fa' : 'en')}` },
      { label: { en: 'DOKKOI hits', fa: 'ضربه‌های دوکوی' }, value: fmtNumber(this.perfects, fa ? 'fa' : 'en') },
      { label: { en: 'Salt bags left', fa: 'کیسه‌های نمک باقی‌مانده' }, value: fmtNumber(this.lives, fa ? 'fa' : 'en') },
    ];
    const result: GameResult = {
      score: this.score,
      stats,
      meta: { champion, beaten: this.beaten, bestCombo: this.bestCombo, perfects: this.perfects, lives: this.lives },
    };
    this.ctx.finish(result);
  }

  // ── Particles ──────────────────────────────────────────────────────────

  private spawnImpact(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * TAU;
      const sp = 100 + this.rng() * 280;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp + 90,
        vy: Math.sin(a) * sp * 0.7 - 40,
        life: 0.25 + this.rng() * 0.3,
        max: 0.55,
        size: 7 + this.rng() * 9,
        color,
        kind: 'star',
        rot: this.rng() * TAU,
        vr: (this.rng() - 0.5) * 12,
        gravity: 160,
      });
    }
  }

  private spawnConfetti(x: number, y: number, count: number, palette?: string[]): void {
    const cols = palette ?? [VERMILION, GOLD, '#2F7D62', '#3F7FD0', '#FFFFFF', '#F39D8C'];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (this.rng() - 0.5) * 2.2;
      const sp = 180 + this.rng() * 460;
      this.particles.push({
        x: x + (this.rng() - 0.5) * 120,
        y: y + (this.rng() - 0.5) * 40,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.7 + this.rng() * 0.8,
        max: 1.5,
        size: 6 + this.rng() * 9,
        color: cols[i % cols.length],
        kind: 'confetti',
        rot: this.rng() * TAU,
        vr: (this.rng() - 0.5) * 16,
        gravity: 480,
      });
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= Math.exp(-dt * 1.4);
      p.rot += p.vr * dt;
    }
    if (this.particles.length > 340) this.particles.splice(0, this.particles.length - 340);
  }

  // ── Background cache ───────────────────────────────────────────────────

  private ensureBackground(): void {
    if (this.bgCanvas && this.bgH === this.H) return;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = Math.ceil(this.H);
    const b = c.getContext('2d');
    if (!b) return;
    this.paintBackground(b, this.H);
    this.bgCanvas = c;
    this.bgH = this.H;
  }

  private paintBackground(b: CanvasRenderingContext2D, H: number): void {
    const rng = mulberry32((this.ctx.seed ^ 0x77617368) >>> 0);
    // washi paper
    const bg = b.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#F6ECD9');
    bg.addColorStop(0.55, PAPER);
    bg.addColorStop(1, '#EADCC3');
    b.fillStyle = bg;
    b.fillRect(0, 0, W, H);
    // paper fibres
    for (let i = 0; i < 160; i++) {
      const x = rng() * W;
      const y = rng() * H;
      const len = 14 + rng() * 46;
      const a = rng() * TAU;
      b.strokeStyle = `rgba(${rng() > 0.5 ? '255,255,255' : '120,95,60'},${0.05 + rng() * 0.07})`;
      b.lineWidth = 1 + rng() * 1.8;
      b.beginPath();
      b.moveTo(x, y);
      b.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + 6, y + Math.sin(a) * len * 0.5 - 5, x + Math.cos(a) * len, y + Math.sin(a) * len);
      b.stroke();
    }
    // big vermilion sun
    b.fillStyle = VERMILION;
    b.beginPath();
    b.arc(450, this.cy - 210, 322, 0, TAU);
    b.fill();
    // subtle sun rings
    b.strokeStyle = 'rgba(255, 244, 220, 0.14)';
    b.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      b.beginPath();
      b.arc(450, this.cy - 210, 250 - i * 48, 0, TAU);
      b.stroke();
    }
    // Seigaiha wave bands top and bottom
    this.paintWaves(b, 0, 150, INDIGO, 0.14, 62);
    this.paintWaves(b, H - 132, 132, INDIGO, 0.18, 62);
    // diagonal indigo corner blocks
    b.save();
    b.globalAlpha = 0.9;
    b.fillStyle = INDIGO;
    b.beginPath();
    b.moveTo(0, 0);
    b.lineTo(150, 0);
    b.lineTo(0, 150);
    b.closePath();
    b.fill();
    b.beginPath();
    b.moveTo(W, H);
    b.lineTo(W - 150, H);
    b.lineTo(W, H - 150);
    b.closePath();
    b.fill();
    b.restore();
    // tiny rising-sun rays corner ornaments
    b.strokeStyle = 'rgba(244, 201, 93, 0.8)';
    b.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      b.beginPath();
      b.moveTo(22 + i * 16, 120 - i * 8);
      b.lineTo(64 + i * 16, 118 - i * 8);
      b.stroke();
    }
    void rng;
  }

  private paintWaves(b: CanvasRenderingContext2D, y0: number, height: number, color: string, alpha: number, step: number): void {
    b.save();
    b.beginPath();
    b.rect(0, y0, W, height);
    b.clip();
    b.fillStyle = color;
    b.globalAlpha = alpha * 0.55;
    b.fillRect(0, y0, W, height);
    b.globalAlpha = 1;
    const rows = Math.ceil(height / (step * 0.52)) + 2;
    for (let r = 0; r < rows; r++) {
      const cy = y0 + height + 22 - r * step * 0.5;
      const shift = (r % 2) * (step / 2);
      for (let x = -step + shift; x < W + step; x += step) {
        for (let k = 3; k >= 0; k--) {
          b.beginPath();
          b.arc(x, cy, (step / 2) * (0.45 + k * 0.18), Math.PI, 0);
          b.strokeStyle = k === 3 ? `rgba(243, 231, 207, ${0.78})` : color;
          b.lineWidth = k === 3 ? 5 : 4;
          b.stroke();
        }
      }
    }
    b.restore();
  }

  // ── Rendering ──────────────────────────────────────────────────────────

  frame(dt: number): void {
    this.update(dt);
    this.ensureBackground();
    this.draw();
  }

  private get playerX(): number {
    return 450 - 152 + this.pos * 70;
  }

  private get opponentX(): number {
    return 450 + 152 + this.pos * 170;
  }

  private draw(): void {
    const g = this.g;
    const H = this.H;
    const fa = this.ctx.lang() === 'fa';
    const o = this.opp;

    g.save();
    if (this.shake > 0.3) g.translate((this.rng() - 0.5) * this.shake, (this.rng() - 0.5) * this.shake);
    if (this.bgCanvas) g.drawImage(this.bgCanvas, 0, 0, W, H);
    else {
      g.fillStyle = PAPER;
      g.fillRect(0, 0, W, H);
    }

    this.drawTopHud(g, fa);

    // Dohyō ring
    const cx = 450;
    const cy = this.cy;
    g.save();
    g.fillStyle = 'rgba(29, 41, 70, 0.2)';
    g.beginPath();
    g.ellipse(cx + 10, cy + 26, this.ringRx + 18, this.ringRy + 16, 0, 0, TAU);
    g.fill();
    // straw outer ring
    g.beginPath();
    g.ellipse(cx, cy, this.ringRx, this.ringRy, 0, 0, TAU);
    g.fillStyle = '#D9B170';
    g.fill();
    g.lineWidth = 7;
    g.strokeStyle = INK;
    g.stroke();
    // straw bale segmentation
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, this.ringRx, this.ringRy, 0, 0, TAU);
    g.clip();
    g.strokeStyle = 'rgba(29, 41, 70, 0.22)';
    g.lineWidth = 4;
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (this.ringRx - 22), cy + Math.sin(a) * (this.ringRy - 12));
      g.lineTo(cx + Math.cos(a) * (this.ringRx + 4), cy + Math.sin(a) * (this.ringRy + 2));
      g.stroke();
    }
    g.restore();
    // clay interior
    g.beginPath();
    g.ellipse(cx, cy, this.ringRx - 24, this.ringRy - 18, 0, 0, TAU);
    g.fillStyle = '#F6E0BD';
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = INK;
    g.stroke();
    // inner clay swirl texture
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, this.ringRx - 24, this.ringRy - 18, 0, 0, TAU);
    g.clip();
    g.strokeStyle = 'rgba(200, 160, 110, 0.28)';
    g.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.ellipse(cx, cy, 130 + i * 56, 55 + i * 26, 0, 0.2, Math.PI - 0.2);
      g.stroke();
    }
    g.restore();
    // two shikona-style marks in the clay
    g.fillStyle = 'rgba(29,41,70,0.22)';
    g.beginPath();
    g.ellipse(cx - 70, cy + 18, 10, 5, 0, 0, TAU);
    g.ellipse(cx + 70, cy + 18, 10, 5, 0, 0, TAU);
    g.fill();
    // tassels (4)
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const tx = cx + sx * (this.ringRx - 26);
        const ty = cy + sy * 78;
        g.strokeStyle = INK;
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(tx, ty);
        g.quadraticCurveTo(tx + sx * 22, ty + 18, tx + sx * 16, ty + 44);
        g.stroke();
        g.fillStyle = sx * sy > 0 ? GOLD : VERMILION;
        g.beginPath();
        g.arc(tx + sx * 16, ty + 48, 10, 0, TAU);
        g.fill();
        g.lineWidth = 4;
        g.stroke();
      }
    }
    g.restore();

    // Shadows under wrestlers
    const pX = this.playerX;
    const oX = this.opponentX;
    for (const [x, r, alpha] of [
      [pX, PLAYER.r, 0.22],
      [oX, o.r, 0.22],
    ] as const) {
      g.fillStyle = `rgba(29, 41, 70, ${alpha})`;
      g.beginPath();
      g.ellipse(x + 4, this.feetY + 8, r * 0.98, r * 0.24, 0, 0, TAU);
      g.fill();
    }

    // Wrestlers
    const pFly = this.phase === 'break' || this.phase === 'gameover' ? easeOutCubic(clamp(this.phaseT / 0.6, 0, 1)) : 0;
    const pIn = this.phase === 'intro' ? easeOutCubic(clamp(this.phaseT / 0.4, 0, 1)) : 1;
    const oIn = this.phase === 'intro' ? easeOutCubic(clamp((this.phaseT - 0.1) / 0.4, 0, 1)) : 1;
    const oWound = this.windupT > 0 ? 1 - this.windupT / o.windup : 0;

    // Opponent
    g.save();
    g.translate(oX + (1 - oIn) * 260 + this.oppFly * 320, 0);
    g.rotate(this.oppFly * 1.8);
    g.translate(0, -this.oppFly * 230);
    if (this.oppFly > 0.05) g.globalAlpha = 1 - this.oppFly * 0.7;
    this.drawRikishi(g, 0, this.feetY, o.r, {
      dir: -1,
      skin: o.skin,
      belt: o.belt,
      accent: o.accent,
      isPlayer: false,
      lunge: this.oppLunge,
      hurt: this.oppHurt,
      windup: oWound,
      bounce: Math.sin(this.time * 3.2 + 1.2) * 2,
    });
    g.restore();

    // Player
    if (this.phase !== 'gameover' || this.phaseT < 1.6) {
      g.save();
      g.translate(pX - (1 - pIn) * 240 - pFly * 250, 0);
      g.rotate(-pFly * 1.5);
      g.translate(0, -pFly * 160);
      if (pFly > 0.05) g.globalAlpha = 1 - pFly * 0.55;
      this.drawRikishi(g, 0, this.feetY, PLAYER.r, {
        dir: 1,
        skin: PLAYER.skin,
        belt: PLAYER.belt,
        accent: PLAYER.accent,
        isPlayer: true,
        lunge: this.playerLunge,
        hurt: this.playerHurt,
        windup: 0,
        bounce: Math.sin(this.time * 3.2) * 2,
      });
      g.restore();
    }

    // Rhythm ring around the player's stance
    if (this.phase === 'fight') {
      this.drawRhythmRing(g, pX, this.feetY + 4);
    }

    // Particles
    for (const p of this.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      g.save();
      g.globalAlpha = Math.min(1, a * 1.8);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.color;
      if (p.kind === 'confetti') {
        g.fillRect(-p.size * 0.55, -p.size * 0.32, p.size * 1.1, p.size * 0.64);
      } else if (p.kind === 'star') {
        starPath(g, 0, 0, p.size, p.size * 0.45, 5);
        g.fill();
      } else {
        g.beginPath();
        g.arc(0, 0, p.size, 0, TAU);
        g.fill();
      }
      g.restore();
    }

    // Dust rings
    for (const d of this.dusts) {
      const k = clamp(d.t / d.max, 0, 1);
      g.save();
      g.strokeStyle = d.color;
      g.globalAlpha = (1 - k) * 0.8;
      g.lineWidth = 8 * (1 - k) + 2;
      g.beginPath();
      g.ellipse(d.x, d.y, d.r0 + (d.r1 - d.r0) * easeOutCubic(k), (d.r0 + (d.r1 - d.r0) * easeOutCubic(k)) * 0.34, 0, 0, TAU);
      g.stroke();
      g.restore();
    }

    // Floating text
    for (const f of this.floaters) {
      const k = clamp(f.t / f.dur, 0, 1);
      const pop = easeOutBack(clamp(f.t / 0.16, 0, 1));
      const alpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      g.save();
      g.globalAlpha = alpha;
      g.translate(f.x, f.y - easeOutCubic(k) * 38);
      g.scale(pop, pop);
      g.textAlign = 'center';
      g.font = `800 ${f.size}px ${FONT_DISPLAY}`;
      g.lineJoin = 'round';
      g.strokeStyle = INK;
      g.lineWidth = Math.max(6, f.size * 0.22);
      g.strokeText(f.text, 0, 0);
      g.fillStyle = f.color;
      g.fillText(f.text, 0, 0);
      g.restore();
    }

    // Tug-of-war push bar
    this.drawPushBar(g, fa);
    // Rhythm strip / hint
    this.drawBottomHud(g, fa);

    // Banners (intro / break / gameover / champion)
    this.drawBanners(g, fa);

    if (this.goldFlash > 0.01) {
      g.fillStyle = `rgba(244, 201, 93, ${this.goldFlash * 0.12})`;
      g.fillRect(0, 0, W, H);
    }
    if (this.flash > 0.01) {
      g.fillStyle = `rgba(233, 87, 54, ${this.flash * 0.22})`;
      g.fillRect(0, 0, W, H);
    }
    g.restore();
  }

  private drawTopHud(g: CanvasRenderingContext2D, fa: boolean): void {
    // Score left
    g.save();
    g.textAlign = 'left';
    g.font = `500 21px ${FONT_MONO}`;
    g.fillStyle = '#7A5B3A';
    g.fillText(fa ? 'امتیاز' : 'SCORE', 48, 188);
    g.font = `800 66px ${FONT_DISPLAY}`;
    g.fillStyle = INK;
    g.fillText(fmtNumber(this.score, fa ? 'fa' : 'en'), 44, 252);
    g.restore();

    // Opponent badge center
    const o = this.opp;
    g.save();
    g.textAlign = 'center';
    rr(g, 330, 164, 240, 96, 26);
    g.fillStyle = '#FFF9EC';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.stroke();
    // belt colour stripe
    rr(g, 350, 178, 14, 68, 7);
    g.fillStyle = o.accent;
    g.fill();
    g.font = `800 33px ${FONT_DISPLAY}`;
    g.fillStyle = INK;
    g.fillText(`VS ${o.name}`, 464, 207);
    g.font = `600 17px ${FONT_MONO}`;
    g.fillStyle = '#7A5B3A';
    g.fillText(fa ? o.sub[1] : o.sub[0], 464, 234);
    // ladder pips
    for (let i = 0; i < ROSTER.length; i++) {
      const x = 406 + i * 22;
      g.beginPath();
      g.arc(x, 249, i === this.rosterIndex ? 8 : 5.5, 0, TAU);
      if (i < this.rosterIndex || (i === this.rosterIndex && this.phase === 'champion')) {
        g.fillStyle = VERMILION;
        g.fill();
      } else if (i === this.rosterIndex) {
        g.fillStyle = GOLD;
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.stroke();
      } else {
        g.fillStyle = 'rgba(29, 41, 70, 0.16)';
        g.fill();
      }
    }
    g.restore();

    // Salt bags (lives) right
    g.save();
    g.textAlign = 'right';
    g.font = `500 21px ${FONT_MONO}`;
    g.fillStyle = '#7A5B3A';
    g.fillText(fa ? 'کیسه نمک' : 'SALT BAGS', 852, 188);
    for (let i = 0; i < 3; i++) {
      const x = 848 - i * 50;
      const y = 233;
      const alive = i < this.lives;
      g.save();
      g.translate(x, y);
      g.rotate((i - 1) * 0.08);
      // pouch
      g.beginPath();
      g.moveTo(-15, -22);
      g.quadraticCurveTo(-25, 6, -16, 22);
      g.quadraticCurveTo(0, 30, 16, 22);
      g.quadraticCurveTo(25, 6, 15, -22);
      g.closePath();
      g.fillStyle = alive ? '#FFF9EC' : 'rgba(29,41,70,0.1)';
      g.fill();
      g.strokeStyle = alive ? INK : 'rgba(29,41,70,0.3)';
      g.lineWidth = 4.5;
      g.stroke();
      // tied top
      g.beginPath();
      g.moveTo(-13, -22);
      g.lineTo(-6, -34);
      g.lineTo(0, -25);
      g.lineTo(6, -34);
      g.lineTo(13, -22);
      g.closePath();
      g.fillStyle = alive ? '#FFF9EC' : 'rgba(29,41,70,0.1)';
      g.fill();
      g.strokeStyle = alive ? INK : 'rgba(29,41,70,0.3)';
      g.lineWidth = 4;
      g.stroke();
      if (alive) {
        g.fillStyle = VERMILION;
        g.beginPath();
        g.arc(0, 0, 6, 0, TAU);
        g.fill();
      }
      g.restore();
    }
    g.restore();
  }

  private drawRhythmRing(g: CanvasRenderingContext2D, x: number, y: number): void {
    const cyclePos = this.beatT / CYCLE;
    const inWindow = cyclePos >= WINDOW && !this.beatUsed;
    const used = this.beatUsed;
    const k = clamp(cyclePos / WINDOW, 0, 1);
    const outer = 130;
    const inner = 56;
    const radius = used ? inner : lerp(outer, inner, easeOutCubic(k));
    g.save();
    g.lineCap = 'round';
    // target ring
    g.strokeStyle = inWindow ? GOLD : 'rgba(29, 41, 70, 0.25)';
    g.lineWidth = inWindow ? 9 : 5;
    if (inWindow) {
      g.shadowColor = GOLD;
      g.shadowBlur = 20;
    }
    g.beginPath();
    g.ellipse(x, y, inner, inner * 0.38, 0, 0, TAU);
    g.stroke();
    g.shadowBlur = 0;
    // shrinking ring
    if (!used) {
      g.strokeStyle = inWindow ? '#FFF1B8' : 'rgba(255,255,255,0.92)';
      g.lineWidth = inWindow ? 10 : 7;
      g.beginPath();
      g.ellipse(x, y, radius, radius * 0.38, 0, 0, TAU);
      g.stroke();
    }
    // tiny sparkles when window is open
    if (inWindow) {
      const pulse = 1 + Math.sin(this.time * 24) * 0.08;
      rr(g, x - 62, y - 142, 124, 46 * pulse, 23);
      g.fillStyle = GOLD;
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 4.5;
      g.stroke();
      g.fillStyle = INK;
      g.font = `800 25px ${FONT_DISPLAY}`;
      g.textAlign = 'center';
      g.fillText(this.ctx.lang() === 'fa' ? 'بزن!' : 'TAP!', x, y - 111);
    }
    g.restore();
  }

  private drawPushBar(g: CanvasRenderingContext2D, fa: boolean): void {
    const cx = 450;
    const y = this.pushY;
    const w = 520;
    const h = 26;
    const x0 = cx - w / 2;
    g.save();
    // label
    g.font = `700 19px ${FONT_MONO}`;
    g.textAlign = 'left';
    g.fillStyle = '#7A5B3A';
    g.fillText(fa ? 'تو' : 'YOU', x0 - 4, y - 18);
    g.textAlign = 'right';
    g.fillText(this.opp.name, x0 + w + 4, y - 18);
    // track
    rr(g, x0, y, w, h, h / 2);
    g.fillStyle = '#FFF9EC';
    g.fill();
    g.save();
    g.clip();
    const mid = x0 + w / 2;
    // player side fill and opponent side fill
    const markerX = x0 + ((clamp(this.pos, -1, 1) + 1) / 2) * w;
    g.fillStyle = 'rgba(47, 125, 98, 0.35)';
    g.fillRect(mid, y, Math.max(0, markerX - mid), h);
    g.fillStyle = 'rgba(233, 87, 54, 0.35)';
    if (markerX < mid) g.fillRect(markerX, y, mid - markerX, h);
    g.restore();
    rr(g, x0, y, w, h, h / 2);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.stroke();
    // center line
    g.strokeStyle = 'rgba(29, 41, 70, 0.35)';
    g.lineWidth = 3;
    g.setLineDash([6, 8]);
    g.beginPath();
    g.moveTo(mid, y - 6);
    g.lineTo(mid, y + h + 6);
    g.stroke();
    g.setLineDash([]);
    // marker (little round wrestler head)
    const urgent = markerX < x0 + w * 0.22;
    g.save();
    g.translate(markerX, y + h / 2);
    if (urgent) {
      g.shadowColor = VERMILION;
      g.shadowBlur = 18;
    }
    g.beginPath();
    g.arc(0, 0, 20, 0, TAU);
    g.fillStyle = urgent ? VERMILION : GOLD;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.stroke();
    g.fillStyle = INK;
    g.beginPath();
    g.arc(0, -23, 7, 0, TAU);
    g.fill();
    g.restore();
    g.restore();
  }

  private drawBottomHud(g: CanvasRenderingContext2D, fa: boolean): void {
    const y = this.trackY;
    const cx = 450;
    const x0 = cx - 220;
    const w = 440;
    const h = 34;
    const faOn = this.phase === 'fight';
    const cyclePos = clamp(this.beatT / CYCLE, 0, 1);
    g.save();
    // track
    rr(g, x0, y, w, h, h / 2);
    g.fillStyle = '#FFF9EC';
    g.fill();
    g.save();
    g.clip();
    // gold zone
    g.fillStyle = 'rgba(244, 201, 93, 0.9)';
    g.fillRect(x0 + w * WINDOW, y, w * (1 - WINDOW), h);
    if (cyclePos < WINDOW) {
      g.fillStyle = 'rgba(47, 125, 98, 0.22)';
      g.fillRect(x0, y, w * cyclePos, h);
    }
    // ticks
    g.strokeStyle = 'rgba(29,41,70,0.2)';
    g.lineWidth = 3;
    for (let i = 1; i < 8; i++) {
      if (i === Math.round(8 * WINDOW)) continue;
      g.beginPath();
      g.moveTo(x0 + (i / 8) * w, y + 6);
      g.lineTo(x0 + (i / 8) * w, y + h - 6);
      g.stroke();
    }
    g.restore();
    rr(g, x0, y, w, h, h / 2);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.stroke();
    // beat label on gold zone
    g.font = `800 17px ${FONT_DISPLAY}`;
    g.textAlign = 'center';
    g.fillStyle = INK;
    g.fillText(fa ? 'بزن' : 'TAP', x0 + w * (WINDOW + (1 - WINDOW) / 2), y + 24);
    // marker
    if (faOn) {
      const inWindow = cyclePos >= WINDOW && !this.beatUsed;
      const mx = x0 + 12 + cyclePos * (w - 24);
      g.save();
      g.translate(mx, y + h / 2);
      if (inWindow) {
        g.shadowColor = '#FFE9A8';
        g.shadowBlur = 18;
      }
      g.beginPath();
      g.arc(0, 0, 22, 0, TAU);
      g.fillStyle = this.beatUsed ? 'rgba(29,41,70,0.3)' : inWindow ? '#FFE9A8' : INK;
      g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = '#FFF9EC';
      g.lineWidth = 4;
      g.stroke();
      g.restore();
    }
    // combo line + hint
    g.textAlign = 'center';
    if (this.phase === 'fight') {
      const beatLabel = this.rhythmCombo > 0 ? (fa ? `ضرب ×${fmtNumber(this.rhythmCombo, 'fa')}` : `BEAT ×${this.rhythmCombo}`) : fa ? 'روی ضرب بزن' : 'TAP ON THE BEAT';
      g.font = `700 22px ${FONT_DISPLAY}`;
      g.fillStyle = this.rhythmCombo >= 4 ? VERMILION : INK;
      g.fillText(beatLabel, cx, y + h + 38);
    }
    g.font = `500 18px ${FONT_MONO}`;
    g.fillStyle = 'rgba(29, 41, 70, 0.7)';
    // Sit just above the decorative seigaiha wave band so the hint stays readable.
    g.fillText(fa ? 'هر جا بزنی حساب است · Space هم کار می‌کند' : 'TAP ANYWHERE · SPACE WORKS TOO', cx, this.H - 152);
    g.restore();
  }

  private drawBanners(g: CanvasRenderingContext2D, fa: boolean): void {
    if (this.phase === 'fight') return;
    const cx = 450;
    const cy = this.cy + 72;
    let title = '';
    let sub = '';
    let color = GOLD;
    let k = 0;
    if (this.phase === 'intro') {
      k = clamp(this.phaseT / 0.28, 0, 1);
      title = `VS ${this.opp.name}`;
      sub = fa ? `دور ${fmtNumber(this.rosterIndex + 1, 'fa')} از ۵ · ${this.opp.sub[1]}` : `BOUT ${this.rosterIndex + 1} OF 5 · ${this.opp.sub[0]}`;
      color = GOLD;
    } else if (this.phase === 'break') {
      k = clamp(this.phaseT / 0.25, 0, 1);
      title = fa ? 'بیرون افتادی!' : 'PUSHED OUT!';
      sub = fa ? `${fmtNumber(this.lives, 'fa')} کیسه نمک مانده — دوباره برخیز` : `${this.lives} SALT BAG${this.lives > 1 ? 'S' : ''} LEFT — GET UP!`;
      color = '#FFB59E';
    } else if (this.phase === 'gameover') {
      k = clamp(this.phaseT / 0.25, 0, 1);
      title = fa ? 'باخت کامل!' : 'MATCH OVER';
      sub = fa ? 'تشک لیز بود، دفعه بعد جبران کن' : 'THE RING IS SLIPPERY. REMATCH?';
      color = '#FFB59E';
    } else if (this.phase === 'champion') {
      k = clamp(this.phaseT / 0.3, 0, 1);
      title = fa ? 'قهرمان بزرگ!' : 'GRAND CHAMPION!';
      sub = fa ? `پاداش قهرمانی +${fmtNumber(250 + this.lives * 75, 'fa')}` : `CHAMPION BONUS +${250 + this.lives * 75}`;
      color = GOLD;
    }
    if (!title) return;
    const scale = easeOutBack(k);
    g.save();
    g.translate(cx, cy);
    g.scale(scale, scale);
    g.rotate(-0.035);
    // ribbon
    rr(g, -248, -66, 496, 132, 24);
    g.fillStyle = INK;
    g.fill();
    rr(g, -240, -58, 480, 116, 18);
    g.fillStyle = '#FFF9EC';
    g.fill();
    g.strokeStyle = color;
    g.lineWidth = 6;
    g.stroke();
    // side ribbons
    g.fillStyle = INK;
    g.beginPath();
    g.moveTo(-240, -22);
    g.lineTo(-312, -8);
    g.lineTo(-296, 16);
    g.lineTo(-312, 42);
    g.lineTo(-240, 36);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(240, -22);
    g.lineTo(312, -8);
    g.lineTo(296, 16);
    g.lineTo(312, 42);
    g.lineTo(240, 36);
    g.closePath();
    g.fill();
    g.textAlign = 'center';
    g.font = `800 48px ${FONT_DISPLAY}`;
    g.fillStyle = INK;
    g.fillText(title, 0, -4);
    g.font = `700 21px ${FONT_MONO}`;
    g.fillStyle = color === GOLD ? '#8A5A1E' : VERMILION;
    g.fillText(sub, 0, 32);
    g.restore();
  }

  // ── Rikishi drawing ────────────────────────────────────────────────────

  private drawRikishi(
    g: CanvasRenderingContext2D,
    x: number,
    feetY: number,
    r: number,
    o: { dir: 1 | -1; skin: string; belt: string; accent: string; isPlayer: boolean; lunge: number; hurt: number; windup: number; bounce: number },
  ): void {
    const lw = 7;
    const bodyCy = -r * 1.02;
    g.save();
    g.translate(x, feetY);
    g.scale(o.dir, 1);
    // lunge / hurt / windup offsets
    const lean = (o.isPlayer ? o.lunge : o.lunge * 0.8) * 0.16 + o.windup * -0.08;
    const shakeX = o.hurt > 0 ? Math.sin(this.time * 62) * o.hurt * 10 : 0;
    g.translate(shakeX, 0);
    g.translate(0, 0);
    // feet / legs
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(side * r * 0.46, -r * 0.07, r * 0.34, r * 0.15, 0, 0, TAU);
      g.fillStyle = o.skin;
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = lw;
      g.stroke();
    }
    // whole upper body rotates slightly when lunging / flying
    g.translate(0, -r * 0.02);
    g.rotate(lean);
    g.translate(0, r * 0.02 + o.bounce);

    // Arms (drawn behind body edge, reaching forward)
    const armReach = this.armReach(o);
    // back arm
    this.drawArm(g, r, o.skin, armReach * 0.86, -0.06, lw);
    // front arm
    this.drawArm(g, r, o.skin, armReach, 0.11, lw);

    // Body blob
    g.beginPath();
    g.ellipse(0, bodyCy, r * 0.98, r * 1.08, 0, 0, TAU);
    g.fillStyle = o.skin;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();

    // shading / belly
    g.save();
    g.beginPath();
    g.ellipse(0, bodyCy, r * 0.98, r * 1.08, 0, 0, TAU);
    g.clip();
    // darker bottom shade
    g.fillStyle = 'rgba(120, 62, 38, 0.13)';
    g.beginPath();
    g.ellipse(-r * 0.1, bodyCy + r * 0.72, r * 0.95, r * 0.55, 0, 0, TAU);
    g.fill();
    // belly highlight
    g.fillStyle = 'rgba(255,255,255,0.24)';
    g.beginPath();
    g.ellipse(r * 0.16, bodyCy + r * 0.18, r * 0.5, r * 0.46, -0.2, 0, TAU);
    g.fill();
    // mawashi belt (lower third)
    const beltY = bodyCy + r * 0.56;
    g.fillStyle = o.belt;
    g.beginPath();
    g.moveTo(-r * 1.05, beltY - r * 0.08);
    g.quadraticCurveTo(0, beltY + r * 0.16, r * 1.05, beltY - r * 0.08);
    g.lineTo(r * 1.05, beltY + r * 0.48);
    g.quadraticCurveTo(0, beltY + r * 0.72, -r * 1.05, beltY + r * 0.48);
    g.closePath();
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.8;
    g.beginPath();
    g.moveTo(-r * 1.05, beltY - r * 0.08);
    g.quadraticCurveTo(0, beltY + r * 0.16, r * 1.05, beltY - r * 0.08);
    g.stroke();
    // belt stripes / sagari (hanging cords)
    g.strokeStyle = o.accent;
    g.lineWidth = r * 0.075;
    g.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const bx = i * r * 0.16 + r * 0.1;
      g.beginPath();
      g.moveTo(bx, beltY + r * 0.42);
      g.lineTo(bx + i * r * 0.02, beltY + r * 0.7);
      g.stroke();
    }
    // belt knot at front
    g.fillStyle = o.accent;
    g.beginPath();
    g.ellipse(r * 0.64, beltY + r * 0.3, r * 0.15, r * 0.2, 0.3, 0, TAU);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.65;
    g.stroke();
    // wind-up red overlay
    if (o.windup > 0) {
      g.fillStyle = `rgba(233, 87, 54, ${0.22 + o.windup * 0.25})`;
      g.fillRect(-r * 1.2, bodyCy - r * 1.3, r * 2.4, r * 2.6);
    }
    g.restore();
    // body outline again (belt/arms layering crispness)
    g.beginPath();
    g.ellipse(0, bodyCy, r * 0.98, r * 1.08, 0, 0, TAU);
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();

    // Head
    const headX = r * 0.12;
    const headY = bodyCy - r * 0.94;
    const hr = r * 0.42;
    // ears
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(headX + s * hr * 0.95, headY + r * 0.05, r * 0.075, r * 0.14, 0, 0, TAU);
      g.fillStyle = o.skin;
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = lw * 0.8;
      g.stroke();
    }
    // head circle
    g.beginPath();
    g.arc(headX, headY, hr, 0, TAU);
    g.fillStyle = o.skin;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // hair cap
    g.beginPath();
    g.arc(headX, headY, hr + 1, Math.PI * 1.04, Math.PI * 1.96);
    g.quadraticCurveTo(headX - hr * 0.2, headY - hr * 0.45, headX - hr + 2, headY - hr * 0.1);
    g.closePath();
    g.fillStyle = '#2A2320';
    g.fill();
    // topknot bun
    g.beginPath();
    g.ellipse(headX - r * 0.02, headY - hr * 1.02, r * 0.2, r * 0.13, -0.25, 0, TAU);
    g.fillStyle = '#2A2320';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.8;
    g.stroke();
    g.strokeStyle = o.accent;
    g.lineWidth = r * 0.045;
    g.beginPath();
    g.arc(headX - r * 0.02, headY - hr * 1.02, r * 0.12, 0, Math.PI);
    g.stroke();
    // face (looking toward +x)
    const eyeY = headY - hr * 0.06;
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.75;
    g.lineCap = 'round';
    // eyebrows
    g.beginPath();
    g.moveTo(headX + hr * 0.12, eyeY - hr * 0.34);
    g.lineTo(headX + hr * 0.42, eyeY - hr * 0.2);
    g.moveTo(headX + hr * 0.86, eyeY - hr * 0.16);
    g.lineTo(headX + hr * 0.6, eyeY - hr * 0.3);
    g.stroke();
    // eyes
    g.fillStyle = INK;
    g.beginPath();
    g.ellipse(headX + hr * 0.3, eyeY, hr * 0.1, hr * 0.14, 0, 0, TAU);
    g.ellipse(headX + hr * 0.68, eyeY, hr * 0.1, hr * 0.14, 0, 0, TAU);
    g.fill();
    if (o.windup > 0.15) {
      g.fillStyle = '#E95736';
      g.beginPath();
      g.arc(headX + hr * 0.3, eyeY, hr * 0.05, 0, TAU);
      g.arc(headX + hr * 0.68, eyeY, hr * 0.05, 0, TAU);
      g.fill();
    }
    // mouth
    g.beginPath();
    if (o.hurt > 0.2 || o.windup > 0.3) {
      g.ellipse(headX + hr * 0.5, headY + hr * 0.46, hr * 0.13, hr * 0.16, 0, 0, TAU);
      g.fillStyle = '#5A1F1A';
      g.fill();
    } else {
      g.moveTo(headX + hr * 0.32, headY + hr * 0.42);
      g.quadraticCurveTo(headX + hr * 0.5, headY + hr * 0.56, headX + hr * 0.68, headY + hr * 0.4);
      g.stroke();
    }
    // cheeks
    g.fillStyle = 'rgba(233,87,54,0.22)';
    g.beginPath();
    g.ellipse(headX + hr * 0.16, headY + hr * 0.34, hr * 0.16, hr * 0.1, 0, 0, TAU);
    g.fill();

    // windup exclamation above head
    if (o.windup > 0.05 && !o.isPlayer) {
      const pulse = 1 + Math.sin(this.time * 26) * 0.12;
      g.save();
      g.translate(headX, headY - hr * 1.95);
      g.scale(pulse / 1, pulse);
      rr(g, -26, -26, 52, 58, 16);
      g.fillStyle = VERMILION;
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = lw * 0.8;
      g.stroke();
      g.fillStyle = '#FFF9EC';
      g.font = `800 40px ${FONT_DISPLAY}`;
      g.textAlign = 'center';
      g.fillText('!', 0, 13);
      g.restore();
    }
    g.restore();
  }

  private armReach(o: { isPlayer: boolean; lunge: number; windup: number; hurt: number }): number {
    let reach = 0.92 + o.lunge * 0.5;
    if (!o.isPlayer) {
      reach = 0.92 + o.lunge * 0.45;
      if (o.windup > 0) reach -= o.windup * 0.16;
    } else if (o.lunge > 0) {
      reach = 0.95 + o.lunge * 0.45;
    }
    return reach;
  }

  private drawArm(g: CanvasRenderingContext2D, r: number, skin: string, reach: number, angle: number, lw: number): void {
    g.save();
    g.translate(r * 0.45, -r * 0.94 + angle * r * 3.4);
    g.rotate(angle * 2.2);
    // arm
    rr(g, 0, -r * 0.16, r * 0.62 * reach, r * 0.32, r * 0.16);
    g.fillStyle = skin;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.9;
    g.stroke();
    // hand
    const hx = r * 0.62 * reach;
    g.beginPath();
    g.ellipse(hx + r * 0.06, 0, r * 0.22, r * 0.19, 0, 0, TAU);
    g.fillStyle = skin;
    g.fill();
    g.stroke();
    // fingers
    g.lineWidth = lw * 0.55;
    for (let i = -1; i <= 1; i++) {
      g.beginPath();
      g.moveTo(hx + r * 0.2, i * r * 0.08);
      g.lineTo(hx + r * 0.32, i * r * 0.08 - r * 0.01);
      g.stroke();
    }
    g.restore();
  }
}
