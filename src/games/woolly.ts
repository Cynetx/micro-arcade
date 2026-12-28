import type { GameContext, GameResult, MiniGame } from '../core/types';
import {clamp, easeOutBack, easeOutCubic, FONT_DISPLAY, FONT_MONO, mulberry32, rr, starPath, TAU} from '../core/utils';
import { fmtNumber } from '../core/i18n';

const W = 900;
const INK = '#2A332C';
const REGION_W = 680;
const REGION_H = 640;
const CELL = 10;
const COLS = REGION_W / CELL;
const ROWS = REGION_H / CELL;
const CENTER_RX = 306;
const CENTER_RY = 282;
const CUT_R = 36;
// The visible brush stays slightly smaller than the scored cut so the player is
// never punished for wool that already looks shaved away.
const ERASE_R = 32;
const BRUSH = (ERASE_R + 4) * 2;
const ORDER_TIME = 19;
const ORDERS = 3;

type ShapeKey = 'round' | 'heart' | 'cloud' | 'star' | 'cat' | 'flower';
type Phase = 'cut' | 'judge';

const SHAPES: Record<ShapeKey, { en: string; fa: string }> = {
  round: { en: 'ROUND', fa: 'گرد' },
  heart: { en: 'HEART', fa: 'قلب' },
  cloud: { en: 'CLOUD', fa: 'ابر' },
  star: { en: 'STAR', fa: 'ستاره' },
  cat: { en: 'CAT', fa: 'گربه' },
  flower: { en: 'FLOWER', fa: 'گل' },
};

const EASY: ShapeKey[] = ['round', 'heart', 'cloud'];
const MEDIUM: ShapeKey[] = ['heart', 'cloud', 'cat'];
const HARD: ShapeKey[] = ['star', 'cat', 'flower'];

interface FluffParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  rot: number;
  vr: number;
}

interface Confetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  rot: number;
  vr: number;
  gravity: number;
}

export class WoollyGame implements MiniGame {
  private ctx: GameContext;
  private g: CanvasRenderingContext2D;
  private rng: () => number;

  private H = 1600;
  private cy = 895;
  private regionX = 110;
  private regionY = 575;

  private baseWool!: HTMLCanvasElement;
  private woolCanvas!: HTMLCanvasElement;
  private woolCtx!: CanvasRenderingContext2D;
  private eraser!: HTMLCanvasElement;
  private bgCanvas: HTMLCanvasElement | null = null;
  private bgH = 0;
  private bgCy = 0;

  private fluffMask = new Uint8Array(COLS * ROWS);
  private alive = new Uint8Array(COLS * ROWS);
  private targetMask = new Uint8Array(COLS * ROWS);
  private totalTarget = 0;
  private totalOutside = 0;

  private orderKeys: ShapeKey[] = [];
  private orderIndex = 0;
  private targetPath: Path2D = new Path2D();
  private timeLeft = ORDER_TIME;
  private phase: Phase = 'cut';
  private judgeT = 0;
  private quality = 0;
  private speedBonus = 0;
  private orderScore = 0;
  private orderScores: number[] = [];
  private bestQuality = 0;

  private cutting = false;
  private cutPointer: number | null = null;
  private lastCutX = 0;
  private lastCutY = 0;
  private hasLastCut = false;
  private pointerX = 450;
  private pointerY = 800;
  private lastMoveWall = 0;
  private buzzOn = false;

  private particles: FluffParticle[] = [];
  private confetti: Confetti[] = [];
  private time = 0;
  private ended = false;
  private trimSfxAt = 0;
  private baaAt = 0;
  private readonly doneRect = { x: 290, y: 0, w: 320, h: 82 };

  constructor(ctx: GameContext) {
    this.ctx = ctx;
    this.g = ctx.g;
    this.rng = mulberry32(ctx.seed ^ 0x574f4f4c);
    this.layout();
    this.buildWoolBase();
    this.buildEraser();
    // Three orders per run: one easy, one medium, one hard, chosen by the daily seed.
    this.orderKeys = [
      EASY[Math.floor(this.rng() * EASY.length)],
      MEDIUM[Math.floor(this.rng() * MEDIUM.length)],
      HARD[Math.floor(this.rng() * HARD.length)],
    ];
    this.ctx.setCursor('none');
    this.beginOrder(0);
  }

  // ── Layout / setup ─────────────────────────────────────────────────────

  private layout(): void {
    this.H = this.ctx.h;
    this.cy = 190 + (this.H - 190) * 0.5;
    this.regionX = 450 - REGION_W / 2;
    this.regionY = this.cy - REGION_H / 2;
    this.doneRect.y = this.cy + 364;
  }

  resize(): void {
    const nh = this.ctx.h;
    if (Math.abs(nh - this.H) < 0.5) return;
    this.layout();
    this.bgCanvas = null;
  }

  private buildEraser(): void {
    const c = document.createElement('canvas');
    c.width = BRUSH;
    c.height = BRUSH;
    const b = c.getContext('2d')!;
    const r = BRUSH / 2;
    const grad = b.createRadialGradient(r, r, r * 0.72, r, r, r);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.78, 'rgba(0,0,0,0.95)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = grad;
    b.fillRect(0, 0, BRUSH, BRUSH);
    this.eraser = c;
  }

  private buildWoolBase(): void {
    const c = document.createElement('canvas');
    c.width = REGION_W;
    c.height = REGION_H;
    const b = c.getContext('2d')!;
    const rng = mulberry32(0x776f6f6c);
    this.fluffMask.fill(0);
    const cx = REGION_W / 2;
    const cy = REGION_H / 2;
    const palette = ['#FFF9EC', '#FFF4E2', '#FBEDDA', '#FFF6E8', '#F8E6D0'];
    const cells: Array<{ x: number; y: number; r: number; col: string; col2: string }> = [];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const px = (col + 0.5) * CELL;
        const py = (row + 0.5) * CELL;
        const ex = (px - cx) / CENTER_RX;
        const ey = (py - cy) / CENTER_RY;
        if (ex * ex + ey * ey > 1) continue;
        this.fluffMask[row * COLS + col] = 1;
        const jx = (rng() - 0.5) * 5;
        const jy = (rng() - 0.5) * 5;
        cells.push({
          x: px + jx,
          y: py + jy,
          r: 13 + rng() * 4.5,
          col: palette[Math.floor(rng() * palette.length)],
          col2: rng() > 0.55 ? 'rgba(255,255,255,0.35)' : 'rgba(210,180,145,0.16)',
        });
      }
    }
    // soft under-shadow layer
    b.fillStyle = '#D9BFA0';
    for (const cell of cells) {
      b.beginPath();
      b.arc(cell.x + 2, cell.y + 3.5, cell.r + 1.2, 0, TAU);
      b.fill();
    }
    // fluffy tufts
    for (const cell of cells) {
      b.beginPath();
      b.arc(cell.x, cell.y, cell.r, 0, TAU);
      b.fillStyle = cell.col;
      b.fill();
      // tiny crescent shading
      b.beginPath();
      b.arc(cell.x - cell.r * 0.25, cell.y - cell.r * 0.28, cell.r * 0.35, 0, TAU);
      b.fillStyle = cell.col2;
      b.fill();
    }
    // curly wool markings
    b.strokeStyle = 'rgba(196, 164, 128, 0.42)';
    b.lineWidth = 2.6;
    b.lineCap = 'round';
    for (let i = 0; i < 95; i++) {
      const ang = rng() * TAU;
      const dist = Math.sqrt(rng()) * 0.82;
      const x = cx + Math.cos(ang) * dist * CENTER_RX;
      const y = cy + Math.sin(ang) * dist * CENTER_RY;
      b.beginPath();
      b.arc(x, y, 6 + rng() * 5, 0.2, Math.PI * 1.45);
      b.stroke();
    }
    this.baseWool = c;
    const wc = document.createElement('canvas');
    wc.width = REGION_W;
    wc.height = REGION_H;
    this.woolCanvas = wc;
    this.woolCtx = wc.getContext('2d')!;
  }

  private addCircle(p: Path2D, cx: number, cy: number, r: number): void {
    p.moveTo(cx + r, cy);
    p.arc(cx, cy, r, 0, TAU);
  }

  private makeTargetPath(key: ShapeKey): Path2D {
    const p = new Path2D();
    switch (key) {
      case 'round':
        this.addCircle(p, 0, 8, 202);
        break;
      case 'heart':
        p.moveTo(0, 188);
        p.bezierCurveTo(-256, 18, -198, -186, -78, -156);
        p.bezierCurveTo(-28, -144, 0, -104, 0, -66);
        p.bezierCurveTo(0, -104, 28, -144, 78, -156);
        p.bezierCurveTo(198, -186, 256, 18, 0, 188);
        p.closePath();
        break;
      case 'cloud': {
        const circles: Array<[number, number, number]> = [
          [-40, -70, 104],
          [-146, -6, 86],
          [66, -48, 90],
          [150, 16, 78],
          [-80, 58, 92],
          [44, 66, 96],
          [0, 10, 120],
        ];
        for (const [x, y, r] of circles) this.addCircle(p, x, y, r);
        break;
      }
      case 'star': {
        const cy = 12;
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = i % 2 === 0 ? 230 : 110;
          const x = Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (i === 0) p.moveTo(x, y);
          else p.lineTo(x, y);
        }
        p.closePath();
        break;
      }
      case 'cat': {
        // ears + head as union subpaths
        p.moveTo(-172, -34);
        p.lineTo(-152, -198);
        p.lineTo(-42, -110);
        p.closePath();
        p.moveTo(172, -34);
        p.lineTo(152, -198);
        p.lineTo(42, -110);
        p.closePath();
        this.addCircle(p, 0, 30, 172);
        break;
      }
      case 'flower': {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU - Math.PI / 2;
          this.addCircle(p, Math.cos(a) * 118, Math.sin(a) * 118 + 4, 94);
        }
        this.addCircle(p, 0, 4, 86);
        break;
      }
    }
    return p;
  }

  private beginOrder(index: number): void {
    this.orderIndex = index;
    this.phase = 'cut';
    this.judgeT = 0;
    this.timeLeft = ORDER_TIME;
    this.cutting = false;
    this.cutPointer = null;
    this.hasLastCut = false;
    this.pointerX = 450;
    this.pointerY = this.cy;
    this.lastMoveWall = 0;
    this.setBuzz(false);
    this.quality = 0;
    this.speedBonus = 0;
    this.orderScore = 0;
    this.particles = [];
    this.confetti = [];
    const key = this.orderKeys[Math.min(index, this.orderKeys.length - 1)];
    this.targetPath = this.makeTargetPath(key);
    this.buildTargetMask();
    // reset wool canvas + alive grid
    this.woolCtx.globalCompositeOperation = 'source-over';
    this.woolCtx.clearRect(0, 0, REGION_W, REGION_H);
    this.woolCtx.drawImage(this.baseWool, 0, 0);
    this.alive.set(this.fluffMask);
    this.ctx.audio.baa();
    this.ctx.audio.pop(0.9);
    this.ctx.haptic('light');
  }

  private buildTargetMask(): void {
    const c = document.createElement('canvas');
    c.width = REGION_W;
    c.height = REGION_H;
    const b = c.getContext('2d')!;
    b.translate(REGION_W / 2, REGION_H / 2);
    b.fillStyle = '#ffffff';
    b.fill(this.targetPath);
    const data = b.getImageData(0, 0, REGION_W, REGION_H).data;
    this.targetMask.fill(0);
    let total = 0;
    let outside = 0;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const i = row * COLS + col;
        const px = Math.floor((col + 0.5) * CELL);
        const py = Math.floor((row + 0.5) * CELL);
        const inside = data[(py * REGION_W + px) * 4 + 3] > 120;
        if (inside) {
          this.targetMask[i] = 1;
          total++;
        } else if (this.fluffMask[i]) {
          outside++;
        }
      }
    }
    this.totalTarget = total;
    this.totalOutside = outside;
  }

  private currentKey(): ShapeKey {
    return this.orderKeys[Math.min(this.orderIndex, this.orderKeys.length - 1)];
  }

  // ── Input ──────────────────────────────────────────────────────────────

  pointerDown(x: number, y: number, id: number): void {
    if (this.ended) return;
    this.lastMoveWall = performance.now();
    this.pointerX = x;
    this.pointerY = y;
    void this.ctx.audio.ensure();
    if (this.phase === 'judge') {
      if (this.judgeT > 0.55) this.nextOrder();
      return;
    }
    // Done button?
    const d = this.doneRect;
    if (x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h) {
      this.judge(true);
      return;
    }
    // Don't start cutting from the very top HUD strip or the bottom hint area
    if (y < 300) return;
    this.cutting = true;
    this.cutPointer = id;
    this.hasLastCut = false;
    this.trimTo(x, y);
  }

  pointerMove(x: number, y: number, id: number): void {
    this.pointerX = x;
    this.pointerY = y;
    this.lastMoveWall = performance.now();
    if (this.cutting && id === this.cutPointer) this.trimTo(x, y);
  }

  pointerUp(_x: number, _y: number, id: number): void {
    if (id === this.cutPointer || this.cutPointer === null) {
      this.cutting = false;
      this.cutPointer = null;
      this.hasLastCut = false;
      this.setBuzz(false);
    }
  }

  keyDown(code: string): void {
    if (code === 'Space' || code === 'Enter') {
      if (this.phase === 'judge') {
        if (this.judgeT > 0.55) this.nextOrder();
      } else {
        this.judge(true);
      }
    }
  }

  debugFinish(score?: number): void {
    if (score !== undefined) this.forcedFinishScore = Math.max(0, Math.round(score));
    this.finishRun();
  }

  private forcedFinishScore: number | null = null;

  /** QA helper: shave everything outside the dotted guide precisely. Returns false while judging. */
  debugAutoShear(): boolean {
    if (this.phase !== 'cut') return false;
    const wc = this.woolCtx;
    wc.save();
    wc.globalCompositeOperation = 'destination-out';
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const i = row * COLS + col;
        if (!this.alive[i] || this.targetMask[i]) continue;
        this.alive[i] = 0;
        const x = (col + 0.5) * CELL;
        const y = (row + 0.5) * CELL;
        wc.beginPath();
        wc.arc(x, y, 9.4, 0, TAU);
        wc.fill();
      }
    }
    wc.restore();
    return true;
  }

  // ── Trimming ───────────────────────────────────────────────────────────

  private setBuzz(on: boolean): void {
    if (this.buzzOn === on) return;
    this.buzzOn = on;
    this.ctx.audio.setBuzz(on);
  }

  private trimTo(vx: number, vy: number): void {
    if (this.phase !== 'cut') return;
    let x0 = vx;
    let y0 = vy;
    if (this.hasLastCut) {
      const dx = vx - this.lastCutX;
      const dy = vy - this.lastCutY;
      const d = Math.hypot(dx, dy);
      const steps = Math.min(14, Math.max(1, Math.ceil(d / 9)));
      x0 = this.lastCutX;
      y0 = this.lastCutY;
      for (let s = 1; s <= steps; s++) {
        this.cutAt(x0 + (dx * s) / steps, y0 + (dy * s) / steps);
      }
    } else {
      this.cutAt(vx, vy);
    }
    this.lastCutX = vx;
    this.lastCutY = vy;
    this.hasLastCut = true;
    this.setBuzz(true);
    // occasional soft snip texture
    if (this.time >= this.trimSfxAt) {
      this.trimSfxAt = this.time + 0.16;
      this.ctx.audio.noise(0.05, { vol: 0.028, type: 'highpass', freq: 3600 });
    }
  }

  private cutAt(vx: number, vy: number): void {
    const lx = vx - this.regionX;
    const ly = vy - this.regionY;
    // visual erase
    this.woolCtx.globalCompositeOperation = 'destination-out';
    this.woolCtx.drawImage(this.eraser, lx - BRUSH / 2, ly - BRUSH / 2);
    // score grid erase
    const cMin = Math.max(0, Math.floor((lx - CUT_R) / CELL));
    const cMax = Math.min(COLS - 1, Math.floor((lx + CUT_R) / CELL));
    const rMin = Math.max(0, Math.floor((ly - CUT_R) / CELL));
    const rMax = Math.min(ROWS - 1, Math.floor((ly + CUT_R) / CELL));
    let removed = 0;
    for (let row = rMin; row <= rMax; row++) {
      for (let col = cMin; col <= cMax; col++) {
        const i = row * COLS + col;
        if (!this.alive[i]) continue;
        const cx = (col + 0.5) * CELL;
        const cy = (row + 0.5) * CELL;
        if ((cx - lx) * (cx - lx) + (cy - ly) * (cy - ly) <= CUT_R * CUT_R) {
          this.alive[i] = 0;
          removed++;
        }
      }
    }
    if (removed > 0 || Math.random() < 0.35) {
      const n = removed > 0 ? 1 + Math.floor(this.rng() * 2) : 1;
      for (let k = 0; k < n; k++) {
        this.particles.push({
          x: vx + (this.rng() - 0.5) * 76,
          y: vy + (this.rng() - 0.5) * 76,
          vx: (this.rng() - 0.5) * 170,
          vy: -20 - this.rng() * 140,
          life: 0.55 + this.rng() * 0.6,
          max: 1.15,
          size: 5 + this.rng() * 6,
          color: ['#FFF9EC', '#FFF2DD', '#F7E3CB', '#FFE8E0'][Math.floor(this.rng() * 4)],
          rot: this.rng() * TAU,
          vr: (this.rng() - 0.5) * 10,
        });
      }
    }
    this.woolCtx.globalCompositeOperation = 'source-over';
    if (this.particles.length > 150) this.particles.splice(0, this.particles.length - 150);
  }

  // ── Judging ────────────────────────────────────────────────────────────

  private judge(byDone: boolean): void {
    if (this.phase !== 'cut' || this.ended) return;
    this.cutting = false;
    this.cutPointer = null;
    this.setBuzz(false);
    let keptTarget = 0;
    let keptOutside = 0;
    for (let i = 0; i < this.alive.length; i++) {
      if (!this.alive[i]) continue;
      if (this.targetMask[i]) keptTarget++;
      else if (this.fluffMask[i]) keptOutside++;
    }
    const raw = (100 * (keptTarget - 1.25 * keptOutside)) / Math.max(1, this.totalTarget);
    this.quality = clamp(Math.round(raw), 0, 100);
    this.speedBonus = byDone ? Math.round(Math.max(0, this.timeLeft) * 0.6) : 0;
    this.orderScore = this.quality + this.speedBonus;
    this.orderScores[this.orderIndex] = this.orderScore;
    this.bestQuality = Math.max(this.bestQuality, this.quality);
    this.phase = 'judge';
    this.judgeT = 0;
    this.ctx.haptic(this.quality >= 80 ? 'success' : this.quality >= 50 ? 'medium' : 'warning');
    this.ctx.audio.thud(0.8);
    this.ctx.audio.baa();
    if (this.quality >= 80) {
      this.ctx.audio.bell(880, 0.07, 0.05);
      this.ctx.audio.bell(1174.66, 0.07, 0.16);
    } else if (this.quality < 45) {
      this.ctx.audio.tone(210, 0.3, { type: 'sawtooth', vol: 0.045, to: 150, delay: 0.15 });
    }
    if (this.quality >= 75) {
      for (let i = 0; i < 46; i++) {
        const a = -Math.PI / 2 + (this.rng() - 0.5) * 2.2;
        const sp = 180 + this.rng() * 420;
        this.confetti.push({
          x: W / 2 + (this.rng() - 0.5) * 340,
          y: this.cy - 40,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0.8 + this.rng() * 0.8,
          max: 1.6,
          size: 6 + this.rng() * 8,
          color: ['#F39D8C', '#F7D46B', '#2F7D62', '#FFF8EC', '#C85C4A'][i % 5],
          rot: this.rng() * TAU,
          vr: (this.rng() - 0.5) * 14,
          gravity: 380,
        });
      }
    }
  }

  private nextOrder(): void {
    if (this.phase !== 'judge') return;
    if (this.orderIndex + 1 >= ORDERS) {
      this.finishRun();
      return;
    }
    this.beginOrder(this.orderIndex + 1);
  }

  private finishRun(): void {
    if (this.ended) return;
    this.ended = true;
    this.setBuzz(false);
    const fa = this.ctx.lang() === 'fa';
    const total = this.forcedFinishScore ?? this.orderScores.reduce((a, b) => a + (b || 0), 0);
    const perfectCuts = this.orderScores.filter((s) => (s || 0) >= 95).length;
    const result: GameResult = {
      score: total,
      stats: [
        { label: { en: 'Best sheep', fa: 'بهترین گوسفند' }, value: `${fmtNumber(this.bestQuality, fa ? 'fa' : 'en')}%` },
        { label: { en: 'Orders 90%+', fa: 'سفارش‌های بالای ۹۰٪' }, value: `${fmtNumber(this.orderScores.filter((s) => (s || 0) >= 90).length, fa ? 'fa' : 'en')} / ${fa ? '۳' : '3'}` },
        { label: { en: 'Golden clippers', fa: 'قیچی طلایی' }, value: fmtNumber(perfectCuts, fa ? 'fa' : 'en') },
      ],
      meta: { orders: this.orderScores.slice(0, ORDERS), bestQuality: this.bestQuality, shapes: this.orderKeys.join(',') },
    };
    this.ctx.finish(result);
  }

  // ── Frame ──────────────────────────────────────────────────────────────

  private update(dt: number): void {
    if (this.ended) return;
    this.time += dt;
    if (this.phase === 'cut') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.judge(false);
      }
    } else {
      this.judgeT += dt;
      if (this.judgeT >= 2.25) {
        this.nextOrder();
        return;
      }
    }
    if (!this.cutting) this.setBuzz(false);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 110 * dt;
      p.vx *= Math.exp(-dt * 1.3);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.confetti.splice(i, 1);
        continue;
      }
      c.vy += c.gravity * dt;
      c.vx *= Math.exp(-dt * 0.8);
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
    }
  }

  frame(dt: number): void {
    this.update(dt);
    this.ensureBackground();
    this.draw();
  }

  private ensureBackground(): void {
    if (this.bgCanvas && this.bgH === this.H && this.bgCy === this.cy) return;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = Math.ceil(this.H);
    const b = c.getContext('2d');
    if (!b) return;
    this.paintBackground(b, this.H);
    this.bgCanvas = c;
    this.bgH = this.H;
    this.bgCy = this.cy;
  }

  private paintBackground(b: CanvasRenderingContext2D, H: number): void {
    const cy = this.cy;
    // pastel mint wallpaper
    const bg = b.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#D9EEE0');
    bg.addColorStop(0.6, '#C9E5D5');
    bg.addColorStop(1, '#BBDCCB');
    b.fillStyle = bg;
    b.fillRect(0, 0, W, H);
    // vertical wallpaper stripes
    for (let x = -40; x < W + 40; x += 84) {
      b.fillStyle = 'rgba(255,255,255,0.16)';
      b.fillRect(x, 0, 38, H);
      b.fillStyle = 'rgba(47,125,98,0.05)';
      b.fillRect(x + 58, 0, 4, H);
    }
    // tiny wallpaper sprigs
    b.fillStyle = 'rgba(47,125,98,0.12)';
    for (let y = 220; y < H; y += 150) {
      for (let x = 46 + ((y / 150) % 2) * 84; x < W; x += 168) {
        b.beginPath();
        b.arc(x, y, 6, 0, TAU);
        b.arc(x - 13, y + 12, 4.5, 0, TAU);
        b.arc(x + 13, y + 12, 4.5, 0, TAU);
        b.fill();
      }
    }

    // floor (tiles) below the pedestal
    const floorY = cy + 268;
    b.fillStyle = '#F6D8C7';
    b.fillRect(0, floorY, W, H - floorY);
    b.strokeStyle = 'rgba(200, 130, 110, 0.28)';
    b.lineWidth = 4;
    for (let i = 0; i < 9; i++) {
      const y = floorY + Math.pow(i / 8, 1.6) * (H - floorY);
      b.beginPath();
      b.moveTo(0, y);
      b.lineTo(W, y);
      b.stroke();
    }
    for (let i = -3; i <= 12; i++) {
      b.beginPath();
      b.moveTo(W / 2 + (i - 4.5) * 86, floorY);
      b.lineTo(W / 2 + (i - 4.5) * 210, H);
      b.stroke();
    }
    b.fillStyle = '#2A332C';
    b.fillRect(0, floorY - 8, W, 8);
    b.fillStyle = '#FFF8EC';
    b.fillRect(0, floorY - 14, W, 7);

    // wall mirror arch
    const mx = 450;
    const mw = 580;
    const mTop = cy - 440;
    const mBot = cy + 250;
    b.save();
    b.beginPath();
    b.moveTo(mx - mw / 2, mBot);
    b.lineTo(mx - mw / 2, mTop + mw / 2);
    b.arc(mx, mTop + mw / 2, mw / 2, Math.PI, 0);
    b.lineTo(mx + mw / 2, mBot);
    b.closePath();
    // frame
    b.fillStyle = '#FFF6E8';
    b.fill();
    b.strokeStyle = INK;
    b.lineWidth = 7;
    b.stroke();
    // inner mirror
    b.beginPath();
    b.moveTo(mx - mw / 2 + 26, mBot - 8);
    b.lineTo(mx - mw / 2 + 26, mTop + mw / 2 + 4);
    b.arc(mx, mTop + mw / 2 + 4, mw / 2 - 26, Math.PI, 0);
    b.lineTo(mx + mw / 2 - 26, mBot - 8);
    b.closePath();
    const mg = b.createLinearGradient(0, mTop, 0, mBot);
    mg.addColorStop(0, '#C3E4D6');
    mg.addColorStop(0.5, '#D8EFE4');
    mg.addColorStop(1, '#BBDDCE');
    b.fillStyle = mg;
    b.fill();
    b.strokeStyle = INK;
    b.lineWidth = 5;
    b.stroke();
    // mirror glass glints
    b.save();
    b.beginPath();
    b.moveTo(mx - mw / 2 + 26, mBot - 8);
    b.lineTo(mx - mw / 2 + 26, mTop + mw / 2 + 4);
    b.arc(mx, mTop + mw / 2 + 4, mw / 2 - 26, Math.PI, 0);
    b.lineTo(mx + mw / 2 - 26, mBot - 8);
    b.closePath();
    b.clip();
    b.strokeStyle = 'rgba(255,255,255,0.28)';
    b.lineWidth = 34;
    for (let i = 0; i < 3; i++) {
      b.beginPath();
      b.moveTo(mx - 300 + i * 190, mBot);
      b.lineTo(mx - 80 + i * 190, mTop);
      b.stroke();
    }
    b.restore();
    b.restore();

    // pedestal
    b.save();
    b.fillStyle = 'rgba(42,51,44,0.18)';
    b.beginPath();
    b.ellipse(460, cy + 286, 318, 68, 0, 0, TAU);
    b.fill();
    b.beginPath();
    b.ellipse(450, cy + 268, 316, 66, 0, 0, TAU);
    b.fillStyle = '#F5C6B4';
    b.fill();
    b.strokeStyle = INK;
    b.lineWidth = 6;
    b.stroke();
    b.beginPath();
    b.ellipse(450, cy + 256, 316, 62, 0, 0, TAU);
    b.fillStyle = '#FADACB';
    b.fill();
    b.stroke();
    // pedestal scallops
    b.strokeStyle = 'rgba(255,248,236,0.8)';
    b.lineWidth = 4;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI;
      const x = 450 + Math.cos(a) * 300;
      const y = cy + 268 + Math.sin(a) * 58;
      b.beginPath();
      b.arc(x, y, 12, 0, Math.PI);
      b.stroke();
    }
    b.restore();

    // little barber shelf left & plant right
    b.save();
    b.fillStyle = '#FFF6E8';
    b.strokeStyle = INK;
    b.lineWidth = 5;
    rr(b, 30, cy - 190, 92, 14, 7);
    b.fill();
    b.stroke();
    const jars = ['#F39D8C', '#F7D46B', '#8FCFE8'];
    for (let i = 0; i < 3; i++) {
      rr(b, 42 + i * 24, cy - 230 - (i === 1 ? 14 : 0), 18, 40 + (i === 1 ? 14 : 0), 6);
      b.fillStyle = jars[i];
      b.fill();
      b.stroke();
    }
    // plant right
    rr(b, 790, cy - 80, 54, 64, 12);
    b.fillStyle = '#F39D8C';
    b.fill();
    b.stroke();
    b.fillStyle = '#2F7D62';
    for (const [dx, dy, ang] of [
      [-18, -100, -0.5],
      [8, -120, 0.1],
      [28, -92, 0.6],
      [0, -88, 0],
    ] as const) {
      b.save();
      b.translate(818 + dx, cy - 80 + dy);
      b.rotate(ang);
      b.beginPath();
      b.ellipse(0, 0, 14, 36, 0, 0, TAU);
      b.fill();
      b.restore();
    }
    b.restore();

    // soft paper grain speckles
    const rng = mulberry32(12345);
    for (let i = 0; i < 220; i++) {
      b.fillStyle = `rgba(42,51,44,${0.02 + rng() * 0.035})`;
      b.fillRect(rng() * W, rng() * H, 2 + rng() * 3, 2 + rng() * 3);
    }

    // bottom shade for hint
    const shade = b.createLinearGradient(0, H - 150, 0, H);
    shade.addColorStop(0, 'rgba(42,51,44,0)');
    shade.addColorStop(1, 'rgba(42,51,44,0.2)');
    b.fillStyle = shade;
    b.fillRect(0, H - 150, W, 150);
  }

  private draw(): void {
    const g = this.g;
    const H = this.H;
    const fa = this.ctx.lang() === 'fa';
    const key = this.currentKey();
    const shape = SHAPES[key];

    g.save();
    if (this.bgCanvas) g.drawImage(this.bgCanvas, 0, 0, W, H);
    else {
      g.fillStyle = '#CFE8D8';
      g.fillRect(0, 0, W, H);
    }

    // sheep ears peeking behind the wool
    for (const s of [-1, 1]) {
      g.save();
      g.translate(450 + s * 292, this.cy - 42);
      g.rotate(s * 0.55);
      g.beginPath();
      g.ellipse(0, 0, 54, 28, 0, 0, TAU);
      g.fillStyle = '#FADACB';
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 6;
      g.stroke();
      g.beginPath();
      g.ellipse(0, 0, 30, 13, 0, 0, TAU);
      g.fillStyle = '#F3B5A4';
      g.fill();
      g.restore();
    }

    // sheep skin beneath the wool
    g.beginPath();
    g.ellipse(450, this.cy + 4, 286, 262, 0, 0, TAU);
    g.fillStyle = '#FCEBDA';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.stroke();
    // soft inner shadow on the skin
    g.save();
    g.beginPath();
    g.ellipse(450, this.cy + 4, 286, 262, 0, 0, TAU);
    g.clip();
    g.fillStyle = 'rgba(200, 160, 130, 0.2)';
    g.beginPath();
    g.ellipse(450, this.cy + 240, 300, 120, 0, 0, TAU);
    g.fill();
    g.restore();

    // Wool layer (erased live while clipping)
    g.drawImage(this.woolCanvas, this.regionX, this.regionY);

    // A hint of the face that will remain, on top of the wool
    if (this.phase === 'cut' || this.judgeT < 0.2) this.drawGuide(g, fa);

    // Sheep face
    this.drawFace(g, key, fa);

    // Particles
    for (const p of this.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      g.save();
      g.globalAlpha = Math.min(1, a * 1.5);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.beginPath();
      g.arc(0, 0, p.size, 0, TAU);
      g.fillStyle = p.color;
      g.fill();
      g.globalAlpha *= 0.4;
      g.beginPath();
      g.arc(p.size * 0.3, p.size * 0.3, p.size * 0.6, 0, TAU);
      g.fillStyle = '#D9BFA0';
      g.fill();
      g.restore();
    }
    for (const c of this.confetti) {
      const a = clamp(c.life / c.max, 0, 1);
      g.save();
      g.globalAlpha = Math.min(1, a * 1.7);
      g.translate(c.x, c.y);
      g.rotate(c.rot);
      g.fillStyle = c.color;
      g.fillRect(-c.size * 0.55, -c.size * 0.32, c.size * 1.1, c.size * 0.64);
      g.restore();
    }

    this.drawHud(g, fa, shape);

    if (this.phase === 'cut') {
      this.drawDoneButton(g, fa);
      // custom clipper cursor
      const showCursor = this.cutting || performance.now() - this.lastMoveWall < 1400;
      if (showCursor) this.drawClipper(g);
    } else {
      this.drawJudgeCard(g, fa);
    }

    // Bottom hint
    g.save();
    g.textAlign = 'center';
    g.font = `600 19px ${FONT_MONO}`;
    g.fillStyle = 'rgba(42, 51, 44, 0.72)';
    const hint =
      this.phase === 'judge'
        ? fa
          ? 'برای ادامه بزن'
          : 'TAP TO CONTINUE'
        : fa
          ? 'پشم‌های بیرون خط‌چین را بتراش · داخل شکل را نگه دار'
          : 'CLIP THE WOOL OUTSIDE THE DOTTED LINE · KEEP WHAT’S INSIDE';
    g.fillText(hint, W / 2, H - 38);
    g.restore();
  }

  private drawGuide(g: CanvasRenderingContext2D, fa: boolean): void {
    g.save();
    g.translate(450, this.cy);
    // soft target fill (slightly milky so the silhouette reads over wool)
    g.fillStyle = 'rgba(255, 248, 232, 0.16)';
    g.fill(this.targetPath);
    g.strokeStyle = '#C4573F';
    g.lineWidth = 7;
    g.setLineDash([5, 15]);
    g.lineCap = 'round';
    g.lineDashOffset = -this.time * 22;
    g.stroke(this.targetPath);
    g.setLineDash([]);
    // small corner sparkles on the guide
    g.fillStyle = '#C4573F';
    for (const [sx, sy] of [
      [-270, -245],
      [270, -245],
      [-270, 245],
      [270, 245],
    ] as const) {
      starPath(g, sx, sy, 10, 4.5, 4, 0);
      g.fill();
    }
    g.restore();
    void fa;
  }

  private drawFace(g: CanvasRenderingContext2D, key: ShapeKey, fa: boolean): void {
    const cx = 450;
    const cy = this.cy + 10;
    const blink = this.time % 3.9 < 0.13;
    const happy = this.phase === 'judge' && this.quality >= 75;
    const sad = this.phase === 'judge' && this.quality < 45;
    g.save();
    // eyes
    for (const s of [-1, 1]) {
      const ex = cx + s * 62;
      const ey = cy - 18;
      if (blink) {
        g.strokeStyle = INK;
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(ex - 17, ey);
        g.quadraticCurveTo(ex, ey + 8, ex + 17, ey);
        g.stroke();
      } else {
        g.beginPath();
        g.ellipse(ex, ey, 15, 19, 0, 0, TAU);
        g.fillStyle = INK;
        g.fill();
        g.beginPath();
        g.arc(ex - 5, ey - 7, 5.5, 0, TAU);
        g.fillStyle = '#FFFFFF';
        g.fill();
        g.beginPath();
        g.arc(ex + 5, ey + 6, 2.6, 0, TAU);
        g.fillStyle = 'rgba(255,255,255,0.7)';
        g.fill();
      }
      // eyelash
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(ex + s * 15, ey - 12);
      g.lineTo(ex + s * 25, ey - 18);
      g.stroke();
    }
    // blush
    g.fillStyle = 'rgba(243, 157, 140, 0.62)';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(cx + s * 105, cy + 26, 27, 15, 0, 0, TAU);
      g.fill();
    }
    // nose
    g.beginPath();
    g.ellipse(cx, cy + 18, 17, 12, 0, 0, TAU);
    g.fillStyle = '#E79B8C';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.stroke();
    g.beginPath();
    g.arc(cx - 6, cy + 20, 2.8, 0, TAU);
    g.fillStyle = INK;
    g.fill();
    g.beginPath();
    g.arc(cx + 6, cy + 20, 2.8, 0, TAU);
    g.fill();
    // mouth
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    if (happy) {
      g.arc(cx, cy + 40, 24, 0.12 * Math.PI, 0.88 * Math.PI);
    } else if (sad) {
      g.arc(cx, cy + 66, 22, 1.18 * Math.PI, 1.82 * Math.PI);
    } else {
      g.moveTo(cx, cy + 38);
      g.quadraticCurveTo(cx - 16, cy + 56, cx - 30, cy + 42);
      g.moveTo(cx, cy + 38);
      g.quadraticCurveTo(cx + 16, cy + 56, cx + 30, cy + 42);
    }
    g.stroke();
    // forehead wool curl
    g.fillStyle = '#FFF9EC';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx - 6, cy - 76, 22, Math.PI * 0.95, Math.PI * 2.05);
    g.quadraticCurveTo(cx + 22, cy - 44, cx + 8, cy - 44);
    g.quadraticCurveTo(cx - 6, cy - 48, cx - 6, cy - 76);
    g.fill();
    g.stroke();
    g.restore();
    void key;
    void fa;
  }

  private drawHud(g: CanvasRenderingContext2D, fa: boolean, shape: { en: string; fa: string }): void {
    // top strip backing gradient
    const grad = g.createLinearGradient(0, 130, 0, 292);
    grad.addColorStop(0, 'rgba(207, 232, 216, 0.94)');
    grad.addColorStop(0.8, 'rgba(207, 232, 216, 0.72)');
    grad.addColorStop(1, 'rgba(207, 232, 216, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, 300);

    const totalSoFar = this.orderScores.reduce((a, b) => a + (b || 0), 0);
    // Score left
    g.save();
    g.textAlign = 'left';
    g.font = `600 21px ${FONT_MONO}`;
    g.fillStyle = 'rgba(42, 51, 44, 0.7)';
    g.fillText(fa ? 'امتیاز' : 'SCORE', 48, 188);
    g.font = `800 66px ${FONT_DISPLAY}`;
    g.fillStyle = INK;
    g.fillText(fmtNumber(totalSoFar, fa ? 'fa' : 'en'), 44, 256);
    g.restore();

    // Center order pill
    g.save();
    rr(g, 306, 166, 288, 92, 28);
    g.fillStyle = '#FFF9EC';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.stroke();
    g.textAlign = 'center';
    g.font = `600 19px ${FONT_MONO}`;
    g.fillStyle = '#8B6A4A';
    g.fillText(fa ? `گوسفند ${fmtNumber(this.orderIndex + 1, 'fa')} از ${fmtNumber(ORDERS, 'fa')}` : `SHEEP ${this.orderIndex + 1} OF ${ORDERS}`, 450, 196);
    g.font = `800 40px ${FONT_DISPLAY}`;
    g.fillStyle = INK;
    g.fillText(fa ? `مدل: ${shape.fa}` : `STYLE: ${shape.en}`, 450, 240);
    // order pips
    for (let i = 0; i < ORDERS; i++) {
      g.beginPath();
      g.arc(374 + i * 76, 266, 6.5, 0, TAU);
      if (i < this.orderIndex || (i === this.orderIndex && this.phase === 'judge')) g.fillStyle = '#2F7D62';
      else if (i === this.orderIndex) g.fillStyle = '#F39D8C';
      else g.fillStyle = 'rgba(42,51,44,0.16)';
      g.fill();
    }
    g.restore();

    // Timer right
    const secs = this.phase === 'cut' ? Math.ceil(this.timeLeft) : 0;
    g.save();
    g.textAlign = 'right';
    g.font = `600 21px ${FONT_MONO}`;
    g.fillStyle = 'rgba(42, 51, 44, 0.7)';
    g.fillText(fa ? 'زمان' : 'TIME', 852, 188);
    g.font = `800 66px ${FONT_DISPLAY}`;
    const low = this.phase === 'cut' && this.timeLeft <= 6;
    if (low) g.fillStyle = `rgb(${200 + Math.round(30 * Math.sin(this.time * 12))}, 70, 55)`;
    else g.fillStyle = INK;
    g.fillText(fa ? fmtNumber(secs, 'fa') : String(secs), 852, 256);
    g.restore();
  }

  private drawDoneButton(g: CanvasRenderingContext2D, fa: boolean): void {
    const d = this.doneRect;
    const hover = this.pointerX >= d.x && this.pointerX <= d.x + d.w && this.pointerY >= d.y && this.pointerY <= d.y + d.h;
    const cx = d.x + d.w / 2;
    const cy = d.y + d.h / 2;
    g.save();
    g.shadowColor = 'rgba(42,51,44,0.3)';
    g.shadowBlur = hover ? 26 : 14;
    g.shadowOffsetY = 8;
    rr(g, d.x, d.y, d.w, d.h, d.h / 2);
    g.fillStyle = hover ? '#3B4A40' : INK;
    g.fill();
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    g.strokeStyle = '#FFF9EC';
    g.lineWidth = 5;
    g.stroke();
    g.fillStyle = '#FFF9EC';
    g.textAlign = 'center';
    g.font = `800 34px ${FONT_DISPLAY}`;
    g.fillText(fa ? 'تمام شد!  ✓' : 'DONE!  ✓', cx, cy + 2);
    g.font = `600 17px ${FONT_MONO}`;
    g.fillStyle = 'rgba(255, 249, 236, 0.72)';
    g.fillText(fa ? 'زود تمام کنی پاداش زمان می‌گیری' : 'FINISH EARLY FOR A SPEED BONUS', cx, d.y + d.h + 28);
    g.restore();
  }

  private drawClipper(g: CanvasRenderingContext2D): void {
    const x = this.pointerX;
    const y = this.pointerY;
    g.save();
    g.translate(x, y);
    // cutting zone ring
    g.strokeStyle = 'rgba(255, 249, 236, 0.9)';
    g.lineWidth = 4;
    g.setLineDash([10, 9]);
    g.lineDashOffset = -this.time * 30;
    g.beginPath();
    g.arc(0, 0, CUT_R - 2, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = 'rgba(42, 51, 44, 0.5)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, CUT_R + 2, 0, TAU);
    g.stroke();
    // scissor / clipper glyph
    g.save();
    g.rotate(this.cutting ? Math.sin(this.time * 42) * 0.16 : -0.35);
    // handles
    g.strokeStyle = INK;
    g.lineWidth = 7;
    g.beginPath();
    g.ellipse(-16, 24, 12, 8, -0.5, 0, TAU);
    g.stroke();
    g.beginPath();
    g.ellipse(16, 24, 12, 8, 0.5, 0, TAU);
    g.stroke();
    // blades
    g.fillStyle = '#FFF9EC';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-10, 14);
    g.lineTo(4, -38);
    g.lineTo(13, -34);
    g.lineTo(-2, 18);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(10, 14);
    g.lineTo(-4, -38);
    g.lineTo(-13, -34);
    g.lineTo(2, 18);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(0, 10, 5, 0, TAU);
    g.fillStyle = '#F7D46B';
    g.fill();
    g.stroke();
    g.restore();
    g.restore();
  }

  private drawJudgeCard(g: CanvasRenderingContext2D, fa: boolean): void {
    const k = easeOutBack(clamp(this.judgeT / 0.32, 0, 1));
    const remark =
      this.quality >= 92
        ? fa
          ? 'پشم‌فوق‌العاده!'
          : 'WOOL-DERFUL!'
        : this.quality >= 75
          ? fa
            ? 'قیچی تمیز!'
            : 'NICE SHEAR!'
          : this.quality >= 50
            ? fa
              ? 'بد نبود!'
              : 'NOT BAD!'
            : fa
              ? 'بععع!'
              : 'BAAAD!';
    const cx = 450;
    const cy = this.doneRect.y + 40;
    g.save();
    g.translate(cx, cy);
    g.scale(k, k);
    g.rotate(-0.025);
    g.shadowColor = 'rgba(42,51,44,0.3)';
    g.shadowBlur = 24;
    g.shadowOffsetY = 10;
    rr(g, -325, -86, 650, 172, 36);
    g.fillStyle = '#FFF9EC';
    g.fill();
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    g.strokeStyle = INK;
    g.lineWidth = 7;
    g.stroke();
    // left: remark + breakdown
    g.textAlign = 'left';
    g.font = `800 42px ${FONT_DISPLAY}`;
    g.fillStyle = this.quality >= 75 ? '#2F7D62' : this.quality >= 50 ? '#8A5A1E' : '#C4573F';
    g.fillText(remark, -290, -16);
    g.font = `600 22px ${FONT_MONO}`;
    g.fillStyle = INK;
    const breakdown = fa
      ? `کیفیت ${fmtNumber(this.quality, 'fa')} + سرعت ${fmtNumber(this.speedBonus, 'fa')} = ${fmtNumber(this.orderScore, 'fa')}`
      : `QUALITY ${this.quality} + SPEED ${this.speedBonus} = ${this.orderScore}`;
    g.fillText(breakdown, -290, 30);
    g.font = `600 18px ${FONT_MONO}`;
    g.fillStyle = 'rgba(42,51,44,0.6)';
    g.fillText(
      this.orderIndex + 1 >= ORDERS ? (fa ? 'آخرین گوسفند! برای دیدن نتیجه بزن' : 'LAST SHEEP! TAP FOR RESULTS') : fa ? 'برای گوسفند بعدی بزن' : 'TAP FOR THE NEXT SHEEP',
      -290,
      62,
    );
    // right: big percent
    g.textAlign = 'right';
    g.font = `800 86px ${FONT_DISPLAY}`;
    g.fillStyle = INK;
    g.fillText(`${fa ? fmtNumber(this.quality, 'fa') : this.quality}%`, 290, 28);
    // little stamp ring
    g.strokeStyle = '#C4573F';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(276, -58, 22, 0, TAU);
    g.stroke();
    g.fillStyle = '#C4573F';
    starPath(g, 276, -58, 13, 5.6, 5);
    g.fill();
    g.restore();
    void fa;
  }
}
