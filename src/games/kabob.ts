import type { GameContext, GameResult, MiniGame } from '../core/types';
import {clamp, easeOutBack, easeOutCubic, FONT_BODY, FONT_DISPLAY, FONT_MONO, heartPath, hexToRgb, mulberry32, rgba, rr} from '../core/utils';
import { fmtNumber } from '../core/i18n';

const W = 900;
const PERFECT_LO = 0.7;
const PERFECT_HI = 0.9;
const GOOD_LO = 0.56;
const BURN_AT = 1.0;
const BAR_MAX = 1.08;
const BASE_COOK = 2.55;
const LANE_COUNT = 3;
const GAP = 22;

interface Lane {
  i: number;
  state: 'waiting' | 'cooking' | 'leaving';
  delay: number;
  leaveT: number;
  enterT: number;
  side: 0 | 1;
  d: number;
  firstQ: number; // -1 pending, 0 raw, 1 good, 2 perfect
  flipT: number;
  shake: number;
  feedback: { text: string; sub: string; color: string; t: number; dur: number } | null;
  smokeT: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  kind: 'spark' | 'smoke' | 'ash';
  rot: number;
  vr: number;
}

interface Ember {
  x: number;
  y: number;
  speed: number;
  phase: number;
  size: number;
  warm: boolean;
}

export class KabobGame implements MiniGame {
  private ctx: GameContext;
  private g: CanvasRenderingContext2D;
  private rng: () => number;
  private lanes: Lane[] = [];
  private particles: Particle[] = [];
  private embers: Ember[] = [];

  private score = 0;
  private hearts = 3;
  private streak = 0;
  private bestStreak = 0;
  private perfects = 0;
  private served = 0;
  private elapsed = 0;
  private shake = 0;
  private flash = 0;
  private comboPulse = 0;
  private pendingEnd = 0;
  private ended = false;
  private time = 0;
  private autoPilot = false;

  private laneH = 360;
  private laneYs: number[] = [];

  constructor(ctx: GameContext) {
    this.ctx = ctx;
    this.g = ctx.g;
    this.rng = mulberry32(ctx.seed ^ 0x4b41424f);
    for (let i = 0; i < LANE_COUNT; i++) {
      this.lanes.push({
        i,
        state: 'waiting',
        delay: 0.45 + i * 0.62,
        leaveT: 0,
        enterT: 0,
        side: 0,
        d: 0.12,
        firstQ: -1,
        flipT: 0,
        shake: 0,
        feedback: null,
        smokeT: 0,
      });
    }
    for (let i = 0; i < 34; i++) {
      this.embers.push({
        x: 30 + this.rng() * 840,
        y: 300 + this.rng() * 1300,
        speed: 24 + this.rng() * 58,
        phase: this.rng() * 6.28,
        size: 2 + this.rng() * 4,
        warm: this.rng() > 0.4,
      });
    }
  }

  // ── Public input ───────────────────────────────────────────────────────

  pointerDown(x: number, y: number): void {
    this.layout();
    for (let i = 0; i < LANE_COUNT; i++) {
      const top = this.laneYs[i];
      if (y >= top && y <= top + this.laneH) {
        void x;
        this.flip(i);
        return;
      }
    }
  }

  pointerMove(): void {
    /* no hover interaction */
  }

  pointerUp(): void {
    /* handled on pointer down */
  }

  keyDown(code: string): void {
    if (code === 'KeyB') {
      // QA / attract-mode autopilot (undocumented shortcut): flips every skewer in the perfect window.
      this.autoPilot = !this.autoPilot;
      return;
    }
    if (code === 'Digit1' || code === 'Numpad1' || code === 'KeyA') this.flip(0);
    else if (code === 'Digit2' || code === 'Numpad2' || code === 'KeyS') this.flip(1);
    else if (code === 'Digit3' || code === 'Numpad3' || code === 'KeyD') this.flip(2);
    else if (code === 'Space' || code === 'Enter') {
      // Helpful keyboard shortcut: flip the most urgent skewer.
      let best = -1;
      let bestD = -1;
      for (let i = 0; i < LANE_COUNT; i++) {
        const l = this.lanes[i];
        if (l.state === 'cooking' && l.d > bestD && l.d > 0.5) {
          bestD = l.d;
          best = i;
        }
      }
      if (best >= 0) this.flip(best);
    }
  }

  debugFinish(score?: number): void {
    if (score !== undefined) this.score = Math.max(0, Math.round(score));
    this.finishRun();
  }

  // ── Simulation ─────────────────────────────────────────────────────────

  private speedMult(): number {
    return 1 + Math.min(0.86, this.served * 0.03 + this.elapsed * 0.0062);
  }

  private beginLane(i: number): void {
    const l = this.lanes[i];
    l.state = 'cooking';
    l.side = 0;
    l.d = 0.12;
    l.firstQ = -1;
    l.flipT = 0;
    l.enterT = 0;
    l.leaveT = 0;
    l.feedback = null;
    l.shake = 0;
    l.delay = 0;
  }

  private flip(i: number): void {
    if (this.ended || this.pendingEnd > 0) return;
    const l = this.lanes[i];
    void i;
    if (l.state !== 'cooking') return;
    const d = l.d;
    const quality = d >= PERFECT_LO && d <= PERFECT_HI ? 2 : d >= GOOD_LO && d <= 1.0 ? 1 : 0;
    const fa = this.ctx.lang() === 'fa';
    const mult = 1 + this.streak;
    let pts = 0;
    if (quality === 2) {
      pts = 10 * mult;
      this.streak = Math.min(8, this.streak + 1);
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.perfects++;
      this.comboPulse = 1;
      this.ctx.audio.sizzle();
      this.ctx.audio.bell(880 + this.streak * 55, 0.045);
      this.ctx.haptic(this.streak >= 4 ? 'medium' : 'light');
      this.spawnSparks(450, this.skewerY(l), 8, '#FFD86B');
    } else if (quality === 1) {
      pts = 4 * mult;
      this.ctx.audio.sizzle();
      this.ctx.audio.pop(1.05);
      this.ctx.haptic('light');
      this.spawnSparks(450, this.skewerY(l), 4, '#FFC15E');
    } else {
      this.streak = 0;
      this.ctx.audio.error();
      this.ctx.haptic('warning');
    }
    l.flipT = 0.24;
    l.shake = quality === 2 ? 7 : quality === 1 ? 3 : 5;

    if (l.side === 0) {
      l.firstQ = quality;
      l.side = 1;
      l.d = 0.12;
      this.score += pts;
      const text = quality === 2 ? `${fa ? 'عالی' : 'PERFECT'} +${fa ? fmtNumber(pts, 'fa') : pts}` : quality === 1 ? `${fa ? 'خوب' : 'GOOD'} +${fa ? fmtNumber(pts, 'fa') : pts}` : fa ? 'خام!' : 'RAW!';
      l.feedback = { text, sub: '', color: quality === 2 ? '#B7F28A' : quality === 1 ? '#FFC15E' : '#FF8A72', t: 0, dur: 0.95 };
      return;
    }

    // Second side: finish the skewer.
    const bothPerfect = l.firstQ === 2 && quality === 2;
    let bonus = 0;
    if (bothPerfect) {
      bonus = 25 * Math.max(1, 1 + this.streak);
      this.score += bonus;
      this.flash = 0.65;
      this.shake = Math.max(this.shake, 9);
      this.ctx.audio.success();
      this.ctx.haptic('success');
      this.spawnSparks(450, this.skewerY(l) - 20, 22, '#FFE08A');
      this.spawnSparks(450, this.skewerY(l), 12, '#FF8A3D');
    } else {
      this.ctx.audio.pop(1.2);
    }
    const total = pts + bonus;
    this.score += pts;
    this.served++;
    let text: string;
    let sub: string;
    let color: string;
    if (bothPerfect) {
      text = `${fa ? 'بوسه سرآشپز' : "CHEF'S KISS"} +${fa ? fmtNumber(total, 'fa') : total}`;
      sub = fa ? 'هر دو طرف عالی!' : 'BOTH SIDES PERFECT!';
      color = '#FFE08A';
    } else if (quality === 2) {
      text = `${fa ? 'عالی' : 'PERFECT'} +${fa ? fmtNumber(total, 'fa') : total}`;
      sub = fa ? 'تحویل شد!' : 'SERVED!';
      color = '#B7F28A';
    } else if (quality === 1) {
      text = `${fa ? 'خوب' : 'GOOD'} +${fa ? fmtNumber(total, 'fa') : total}`;
      sub = fa ? 'تحویل شد!' : 'SERVED!';
      color = '#FFC15E';
    } else {
      text = fa ? 'خام و تحویل!' : 'RAW & SERVED';
      sub = '';
      color = '#FF8A72';
    }
    l.feedback = { text, sub, color, t: 0, dur: bothPerfect ? 1.35 : 1.05 };
    l.state = 'leaving';
    l.leaveT = 0;
    l.d = BURN_AT;
    this.spawnSmoke(450, this.skewerY(l) - 20, bothPerfect ? 10 : 6, bothPerfect ? '#FFF0D4' : '#D8B9A0');
  }

  private burn(i: number): void {
    const l = this.lanes[i];
    const fa = this.ctx.lang() === 'fa';
    l.state = 'leaving';
    l.leaveT = 0;
    l.d = BURN_AT;
    l.feedback = { text: fa ? 'سوخت!' : 'BURNT!', sub: fa ? 'یک قلب پرید' : '−1 HEART', color: '#FF7A5C', t: 0, dur: 1.25 };
    this.hearts = Math.max(0, this.hearts - 1);
    this.streak = 0;
    this.shake = 20;
    this.ctx.audio.error();
    this.ctx.audio.sizzle();
    this.ctx.haptic('error');
    this.spawnSmoke(450, this.skewerY(l) - 10, 18, '#3B2B25');
    this.spawnSparks(450, this.skewerY(l), 12, '#FF6B3D');
    if (this.hearts <= 0 && this.pendingEnd <= 0) {
      this.pendingEnd = 0.95;
      for (const other of this.lanes) {
        if (other !== l && other.state === 'cooking') {
          other.state = 'leaving';
          other.leaveT = 0;
          other.feedback = null;
        }
      }
    }
  }

  private finishRun(): void {
    if (this.ended) return;
    this.ended = true;
    const fa = this.ctx.lang() === 'fa';
    const result: GameResult = {
      score: this.score,
      stats: [
        { label: { en: 'Skewers served', fa: 'سیخ تحویل‌شده' }, value: fmtNumber(this.served, fa ? 'fa' : 'en') },
        { label: { en: 'Best streak', fa: 'بهترین زنجیره' }, value: `×${fmtNumber(1 + this.bestStreak, fa ? 'fa' : 'en')}` },
        { label: { en: 'Perfect flips', fa: 'چرخش عالی' }, value: fmtNumber(this.perfects, fa ? 'fa' : 'en') },
      ],
      meta: { served: this.served, bestStreak: this.bestStreak, perfects: this.perfects },
    };
    this.ctx.finish(result);
  }

  private update(dt: number): void {
    if (this.ended) return;
    this.time += dt;
    this.elapsed += dt;
    this.shake *= Math.exp(-dt * 9);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    this.comboPulse = Math.max(0, this.comboPulse - dt * 3.4);

    const step = (dt * this.speedMult()) / BASE_COOK;

    if (this.pendingEnd > 0) {
      this.pendingEnd -= dt;
      for (const l of this.lanes) {
        if (l.state === 'leaving') l.leaveT += dt;
        if (l.feedback) l.feedback.t += dt;
      }
      this.updateParticles(dt);
      if (this.pendingEnd <= 0) this.finishRun();
      return;
    }

    for (const l of this.lanes) {
      if (l.feedback) {
        l.feedback.t += dt;
        if (l.feedback.t >= l.feedback.dur) l.feedback = null;
      }
      l.flipT = Math.max(0, l.flipT - dt);
      l.shake *= Math.exp(-dt * 10);
      if (l.state === 'waiting') {
        l.delay -= dt;
        if (l.delay <= 0) this.beginLane(l.i);
      } else if (l.state === 'leaving') {
        l.leaveT += dt;
        if (l.leaveT >= 0.36) {
          l.state = 'waiting';
          l.delay = 0.26;
          l.leaveT = 0;
          l.feedback = null;
        }
      } else {
        l.enterT = Math.min(1, l.enterT + dt / 0.26);
        l.d += step;
        if (l.d >= BURN_AT) this.burn(l.i);
        else if (l.d >= PERFECT_LO && l.d <= PERFECT_HI && Math.random() < dt * 16) {
          this.spawnSparks(450 + (this.rng() - 0.5) * 420, this.skewerY(l) - 16, 1, '#FFE08A');
        }
      }
    }
    if (this.autoPilot) {
      for (const l of this.lanes) {
        if (l.state === 'cooking' && l.flipT <= 0.02 && l.d >= 0.75 && l.d <= 0.88) this.flip(l.i);
      }
    }
    this.updateParticles(dt);
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'smoke' ? -22 : 260) * dt;
      p.vx *= Math.exp(-dt * (p.kind === 'smoke' ? 1.2 : 2.2));
      p.rot += p.vr * dt;
    }
    if (this.particles.length > 220) this.particles.splice(0, this.particles.length - 220);
  }

  private spawnSparks(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = 70 + this.rng() * 240;
      this.particles.push({
        x: x + (this.rng() - 0.5) * 260,
        y: y + (this.rng() - 0.5) * 20,
        vx: Math.cos(a) * sp * 0.6,
        vy: -Math.abs(Math.sin(a)) * sp - 60,
        life: 0.35 + this.rng() * 0.35,
        max: 0.7,
        size: 3 + this.rng() * 5,
        color,
        kind: 'spark',
        rot: this.rng() * 6.28,
        vr: (this.rng() - 0.5) * 12,
      });
    }
  }

  private spawnSmoke(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (this.rng() - 0.5) * 300,
        y: y + (this.rng() - 0.5) * 30,
        vx: (this.rng() - 0.5) * 45,
        vy: -35 - this.rng() * 55,
        life: 0.7 + this.rng() * 0.6,
        max: 1.3,
        size: 18 + this.rng() * 24,
        color,
        kind: 'smoke',
        rot: this.rng() * 6.28,
        vr: (this.rng() - 0.5) * 2,
      });
    }
  }

  // ── Layout ─────────────────────────────────────────────────────────────

  private layout(): void {
    const H = this.ctx.h;
    const top = 300;
    const bottom = H - 88;
    const avail = bottom - top;
    const h = Math.min(430, (avail - 2 * GAP - 56) / 3);
    this.laneH = h;
    const total = h * 3 + GAP * 2;
    const start = top + (avail - total) / 2 + 4;
    this.laneYs = [start, start + h + GAP, start + 2 * (h + GAP)];
  }

  private skewerY(l: Lane): number {
    return this.laneYs[l.i] + this.laneH * 0.4;
  }

  // ── Frame ──────────────────────────────────────────────────────────────

  frame(dt: number): void {
    this.update(dt);
    this.layout();
    this.draw();
  }

  private draw(): void {
    const g = this.g;
    const H = this.ctx.h;
    const fa = this.ctx.lang() === 'fa';

    g.save();
    if (this.shake > 0.3) g.translate((this.rng() - 0.5) * this.shake, (this.rng() - 0.5) * this.shake);

    // Warm charcoal backdrop
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#26130C');
    bg.addColorStop(0.45, '#1B0E09');
    bg.addColorStop(1, '#110806');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Subtle Persian diamond lattice
    g.save();
    g.strokeStyle = 'rgba(255, 194, 120, 0.045)';
    g.lineWidth = 2;
    const tile = 84;
    for (let y = -tile; y < H + tile; y += tile) {
      for (let x = -tile; x < W + tile; x += tile * 1.5) {
        const ox = (Math.floor(y / tile) % 2) * tile * 0.75;
        g.beginPath();
        g.moveTo(x + ox, y);
        g.lineTo(x + ox + tile * 0.75, y + tile * 0.5);
        g.lineTo(x + ox, y + tile);
        g.lineTo(x + ox - tile * 0.75, y + tile * 0.5);
        g.closePath();
        g.stroke();
      }
    }
    g.restore();

    // Big warm glow behind the grill
    const midY = (this.laneYs[0] + this.laneYs[2] + this.laneH) / 2;
    const glow = g.createRadialGradient(W / 2, midY, 40, W / 2, midY, 640);
    glow.addColorStop(0, 'rgba(255, 118, 42, 0.25)');
    glow.addColorStop(0.55, 'rgba(255, 100, 30, 0.08)');
    glow.addColorStop(1, 'rgba(255, 100, 30, 0)');
    g.fillStyle = glow;
    g.fillRect(0, midY - 760, W, 1520);

    // Floating embers
    for (const e of this.embers) {
      const y = ((e.y - this.time * e.speed) % (H + 80) + (H + 80)) % (H + 80) - 40;
      const x = e.x + Math.sin(this.time * 0.9 + e.phase) * 22;
      const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(this.time * 2.2 + e.phase));
      g.fillStyle = rgba(e.warm ? '#FF9A4A' : '#FFD27A', a);
      g.beginPath();
      g.arc(x, y, e.size, 0, Math.PI * 2);
      g.fill();
    }

    this.drawHud(g, fa);

    // Outer grill tray
    const top = this.laneYs[0] - 20;
    const bottom = this.laneYs[2] + this.laneH + 20;
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.55)';
    g.shadowBlur = 34;
    g.shadowOffsetY = 16;
    rr(g, 16, top, W - 32, bottom - top, 42);
    g.fillStyle = '#120806';
    g.fill();
    g.restore();
    rr(g, 16, top, W - 32, bottom - top, 42);
    g.strokeStyle = 'rgba(255, 168, 92, 0.16)';
    g.lineWidth = 4;
    g.stroke();

    for (const l of this.lanes) this.drawLane(g, l, fa);

    // Particles (drawn above lanes, clipped loosely to playfield)
    for (const p of this.particles) {
      const a = clamp(p.life / Math.max(0.001, p.max), 0, 1);
      g.save();
      g.globalAlpha = p.kind === 'smoke' ? a * 0.42 : a;
      if (p.kind === 'smoke') {
        g.fillStyle = p.color;
        g.beginPath();
        g.arc(p.x, p.y, p.size * (1.5 - a * 0.7), 0, Math.PI * 2);
        g.fill();
      } else {
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.fillStyle = p.color;
        g.beginPath();
        g.moveTo(0, -p.size);
        g.lineTo(p.size * 0.45, -p.size * 0.3);
        g.lineTo(p.size, 0);
        g.lineTo(p.size * 0.3, p.size * 0.45);
        g.lineTo(0, p.size);
        g.lineTo(-p.size * 0.4, p.size * 0.3);
        g.lineTo(-p.size, 0);
        g.lineTo(-p.size * 0.3, -p.size * 0.4);
        g.closePath();
        g.fill();
      }
      g.restore();
    }

    // Bottom hint
    const hint = fa ? 'وقتی نشانگر به ناحیه سبز رسید، روی سیخ بزن' : 'TAP A SKEWER WHEN ITS MARKER HITS THE GREEN ZONE';
    g.save();
    g.font = `500 20px ${FONT_MONO}`;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255, 219, 178, 0.62)';
    g.fillText(hint, W / 2, H - 42);
    g.restore();

    if (this.flash > 0.01) {
      g.fillStyle = `rgba(255, 214, 120, ${this.flash * 0.22})`;
      g.fillRect(0, 0, W, H);
    }
    g.restore();
  }

  private drawHud(g: CanvasRenderingContext2D, fa: boolean): void {
    // Score
    g.save();
    g.font = `500 21px ${FONT_MONO}`;
    g.fillStyle = '#E6B37C';
    g.textAlign = 'left';
    g.fillText(fa ? 'امتیاز' : 'SCORE', 48, 186);
    g.font = `800 78px ${FONT_DISPLAY}`;
    g.fillStyle = '#FFF3DC';
    g.textBaseline = 'alphabetic';
    g.fillText(fa ? fmtNumber(this.score, 'fa') : fmtNumber(this.score), 44, 258);
    g.restore();

    // Streak pill
    const active = this.streak > 0;
    const pw = 196;
    const px = W / 2 - pw / 2;
    const py = 184;
    const pulse = 1 + this.comboPulse * 0.12;
    g.save();
    g.translate(W / 2, py + 33);
    g.scale(pulse, pulse);
    g.translate(-W / 2, -(py + 33));
    rr(g, px, py, pw, 66, 33);
    g.fillStyle = active ? '#FF7A2F' : 'rgba(255, 240, 220, 0.07)';
    g.fill();
    g.strokeStyle = active ? '#FFDCA8' : 'rgba(255, 224, 190, 0.22)';
    g.lineWidth = 4;
    g.stroke();
    g.textAlign = 'center';
    g.fillStyle = active ? '#2A1108' : '#EBCBA6';
    g.font = `700 22px ${FONT_MONO}`;
    g.fillText(fa ? 'زنجیره' : 'STREAK', W / 2 - 36, py + 43);
    g.font = `800 38px ${FONT_DISPLAY}`;
    g.fillText(`×${fa ? fmtNumber(1 + this.streak, 'fa') : 1 + this.streak}`, W / 2 + 48, py + 46);
    g.restore();

    // Hearts
    for (let i = 0; i < 3; i++) {
      const hx = 846 - i * 50;
      const hy = 205;
      heartPath(g, hx, hy, 32);
      if (i < this.hearts) {
        g.fillStyle = '#FF6B4A';
        g.fill();
        g.strokeStyle = '#FFE3C2';
        g.lineWidth = 3.5;
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.beginPath();
        g.ellipse(hx - 7, hy - 8, 5, 3, -0.6, 0, Math.PI * 2);
        g.fill();
      } else {
        g.strokeStyle = 'rgba(255, 224, 190, 0.28)';
        g.lineWidth = 4;
        g.stroke();
      }
    }
    g.font = `500 18px ${FONT_MONO}`;
    g.fillStyle = 'rgba(255, 220, 186, 0.72)';
    g.textAlign = 'right';
    g.fillText(fa ? `تحویل ${fmtNumber(this.served, 'fa')}` : `SERVED ${String(this.served).padStart(2, '0')}`, 850, 252);
  }

  private drawLane(g: CanvasRenderingContext2D, l: Lane, fa: boolean): void {
    const y0 = this.laneYs[l.i];
    const h = this.laneH;
    const x0 = 34;
    const w = W - 68;

    let laneAlpha = 1;
    let slideX = 0;
    if (l.state === 'leaving') {
      const t = clamp(l.leaveT / 0.36, 0, 1);
      laneAlpha = 1 - t * t;
      slideX = easeOutCubic(t) * 120;
    }

    const hot = l.state === 'cooking' && l.d >= PERFECT_LO && l.d <= PERFECT_HI;
    const late = l.state === 'cooking' && l.d > 0.9;
    const sy = this.skewerY(l);

    g.save();
    g.globalAlpha = laneAlpha;
    g.translate(slideX, 0);

    // Lane plate
    rr(g, x0, y0, w, h, 34);
    const plate = g.createLinearGradient(0, y0, 0, y0 + h);
    plate.addColorStop(0, '#30170F');
    plate.addColorStop(0.55, '#24110C');
    plate.addColorStop(1, '#1A0C08');
    g.fillStyle = plate;
    g.fill();
    g.lineWidth = hot ? 5 : 4;
    g.strokeStyle = late ? `rgba(255, 96, 58, ${0.55 + 0.35 * Math.sin(this.time * 22)})` : hot ? 'rgba(155, 227, 138, 0.7)' : 'rgba(255, 180, 110, 0.14)';
    g.stroke();

    // Inner top highlight
    g.save();
    rr(g, x0, y0, w, h, 34);
    g.clip();

    // Warm floor glow from coals
    const coalGlow = g.createRadialGradient(W / 2, sy + 56, 20, W / 2, sy + 56, 430);
    const glowStrength = l.state === 'cooking' ? 0.3 : 0.16;
    coalGlow.addColorStop(0, `rgba(255, 112, 40, ${glowStrength})`);
    coalGlow.addColorStop(0.6, 'rgba(255, 90, 30, 0.06)');
    coalGlow.addColorStop(1, 'rgba(255, 90, 30, 0)');
    g.fillStyle = coalGlow;
    g.fillRect(x0, y0, w, h);

    // Coals
    for (let c = 0; c < 13; c++) {
      const cx = 96 + c * 59;
      const cy = sy + 52 + Math.sin(c * 2.7) * 7;
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 3.1 + c * 1.9 + l.i);
      g.fillStyle = rgba(c % 3 === 0 ? '#FFB13D' : '#FF6A2A', 0.24 + pulse * 0.22);
      g.beginPath();
      g.ellipse(cx, cy, 25, 11, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = rgba('#FFE7A8', 0.3 + pulse * 0.35);
      g.beginPath();
      g.ellipse(cx, cy - 1, 11, 4, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Flames behind the skewer
    if (l.state === 'cooking' || l.state === 'waiting') {
      for (let f = 0; f < 3; f++) {
        const fx = 190 + f * 260;
        const flick = Math.sin(this.time * 9 + f * 2.1 + l.i) * 8;
        const fh = 52 + flick + (l.state === 'cooking' ? l.d * 12 : 4);
        this.drawFlame(g, fx, sy + 42, fh);
      }
    }

    if (l.state === 'waiting') {
      g.globalAlpha = laneAlpha * 0.55;
      g.font = `500 24px ${FONT_MONO}`;
      g.fillStyle = '#E7BE94';
      g.textAlign = 'center';
      g.fillText(fa ? '… سفارش بعدی' : 'NEXT ORDER…', W / 2, sy + 4);
      g.restore();
      g.restore();
      return;
    }

    // ── Skewer ──
    const enterOffset = l.state === 'cooking' ? -(1 - easeOutCubic(l.enterT)) * 300 : 0;
    const shakeX = l.shake > 0.1 ? Math.sin(this.time * 70 + l.i) * l.shake : 0;
    const shakeY = l.shake > 0.1 ? Math.cos(this.time * 63 + l.i) * l.shake * 0.45 : 0;
    g.save();
    g.translate(enterOffset + shakeX, shakeY);

    // metal rod
    g.strokeStyle = '#D8B47C';
    g.lineWidth = 11;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(98, sy);
    g.lineTo(802, sy);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.28)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(104, sy - 3);
    g.lineTo(796, sy - 3);
    g.stroke();
    // loop handle
    g.strokeStyle = '#E6C896';
    g.lineWidth = 8;
    g.beginPath();
    g.arc(92, sy, 17, Math.PI * 0.55, Math.PI * 1.45);
    g.stroke();

    // flip squish
    const phase = l.flipT > 0 ? 1 - l.flipT / 0.24 : 0;
    const squish = l.flipT > 0 ? Math.max(0.22, Math.abs(Math.cos(phase * Math.PI))) : 1;

    const dVal = l.d;
    const cook = clamp(dVal, 0, 1.06);
    const chunkW = this.laneH < 390 ? 56 : 61;
    const chunkH = chunkW * 0.68 * squish;
    const gap = 10;
    const total = 7 * chunkW + 6 * gap;
    const startX = W / 2 - total / 2;
    const types: Array<'meat' | 'tomato' | 'onion' | 'pepper'> = ['meat', 'meat', 'tomato', 'meat', 'onion', 'meat', 'tomato'];
    for (let c = 0; c < 7; c++) {
      const cx = startX + c * (chunkW + gap);
      const cy = sy - chunkH / 2;
      let raw = '#C0604B';
      let done = '#93401F';
      let char = '#2B1510';
      const type = types[(c + l.i) % types.length];
      if (type === 'tomato') {
        raw = '#E35A3E';
        done = '#B93624';
        char = '#3A1712';
      } else if (type === 'onion') {
        raw = '#F6E6CB';
        done = '#D9A96A';
        char = '#3A2014';
      } else if (type === 'pepper') {
        raw = '#79B761';
        done = '#4C7A38';
        char = '#1F2A18';
      }
      const col = dVal > 1.0 ? char : cook < 0.72 ? mix(raw, done, clamp((cook - 0.1) / 0.62, 0, 1)) : mix(done, char, clamp((cook - 0.72) / 0.3, 0, 0.35));
      rr(g, cx, cy, chunkW, chunkH, chunkH * 0.38);
      g.fillStyle = col;
      g.fill();
      g.lineWidth = 4.5;
      g.strokeStyle = '#1A0C08';
      g.stroke();

      if (squish > 0.4) {
        // glossy highlight
        g.fillStyle = 'rgba(255, 235, 200, 0.16)';
        rr(g, cx + chunkW * 0.16, cy + chunkH * 0.14, chunkW * 0.42, chunkH * 0.2, chunkH * 0.1);
        g.fill();
        // sear marks
        if (type === 'meat' && cook > 0.52) {
          g.strokeStyle = 'rgba(30, 12, 8, 0.55)';
          g.lineWidth = 4;
          g.lineCap = 'round';
          for (let s = -1; s <= 1; s++) {
            g.beginPath();
            g.moveTo(cx + chunkW * 0.3 + s * 11, cy + chunkH * 0.24);
            g.lineTo(cx + chunkW * 0.46 + s * 11, cy + chunkH * 0.76);
            g.stroke();
          }
        }
        // sizzle gleam in the perfect window
        if (dVal >= PERFECT_LO && dVal <= PERFECT_HI) {
          g.fillStyle = 'rgba(255, 226, 140, 0.5)';
          g.beginPath();
          g.arc(cx + chunkW * 0.72, cy + chunkH * 0.28, 4.5, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    g.restore(); // skewer

    // Side progress dots + label (top-left of lane)
    g.textAlign = 'left';
    g.font = `600 19px ${FONT_MONO}`;
    g.fillStyle = '#D8AE80';
    g.fillText(fa ? `روی ${l.side === 0 ? '۱' : '۲'} از ۲` : `SIDE ${l.side + 1} / 2`, x0 + 30, y0 + 38);
    const dotStart = x0 + (fa ? 160 : 148);
    for (let s = 0; s < 2; s++) {
      const q = s === 0 ? l.firstQ : -1;
      const dx = dotStart + s * 30;
      const dy = y0 + 31;
      g.beginPath();
      g.arc(dx, dy, 9, 0, Math.PI * 2);
      if (q === 2) {
        g.fillStyle = '#9BE38A';
        g.fill();
      } else if (q === 1) {
        g.fillStyle = '#FFC15E';
        g.fill();
      } else if (q === 0) {
        g.fillStyle = '#FF7A5C';
        g.fill();
      } else if (s === l.side) {
        g.fillStyle = '#FFD86B';
        g.fill();
      } else {
        g.strokeStyle = 'rgba(255, 220, 190, 0.35)';
        g.lineWidth = 3;
        g.stroke();
      }
    }

    // TAP prompt when in the perfect window
    if (hot && !l.feedback) {
      const pulse = 1 + Math.sin(this.time * 16) * 0.06;
      g.save();
      g.translate(744, sy - chunkH * 0.8 - 30);
      g.scale(pulse, pulse);
      rr(g, -62, -25, 124, 42, 21);
      g.fillStyle = '#9BE38A';
      g.fill();
      g.fillStyle = '#10250D';
      g.font = `800 23px ${FONT_DISPLAY}`;
      g.textAlign = 'center';
      g.fillText(fa ? 'بزن!' : 'TAP!', 0, 5);
      g.restore();
    } else if (late && !l.feedback) {
      g.fillStyle = `rgba(255, 118, 80, ${0.65 + 0.35 * Math.sin(this.time * 24)})`;
      g.font = `800 30px ${FONT_DISPLAY}`;
      g.textAlign = 'center';
      g.fillText('!', 752, sy - 38);
    }

    // Feedback pop
    if (l.feedback) {
      const f = l.feedback;
      const t = clamp(f.t / f.dur, 0, 1);
      const pop = easeOutBack(clamp(f.t / 0.22, 0, 1));
      const rise = easeOutCubic(t) * 26;
      const alpha = t > 0.72 ? 1 - (t - 0.72) / 0.28 : 1;
      g.save();
      g.globalAlpha = laneAlpha * alpha;
      g.translate(450, sy - chunkH * 0.6 - 64 - rise);
      g.scale(pop, pop);
      g.textAlign = 'center';
      g.font = `800 46px ${FONT_DISPLAY}`;
      g.lineJoin = 'round';
      g.strokeStyle = '#190B07';
      g.lineWidth = 10;
      g.strokeText(f.text, 0, 0);
      g.fillStyle = f.color;
      g.fillText(f.text, 0, 0);
      if (f.sub) {
        g.font = `700 22px ${FONT_MONO}`;
        g.lineWidth = 6;
        g.strokeText(f.sub, 0, 32);
        g.fillStyle = '#FFF0D4';
        g.fillText(f.sub, 0, 32);
      }
      g.restore();
    }

    // "NEXT" ghost during leaving
    if (l.state === 'leaving' && l.leaveT > 0.08) {
      g.globalAlpha = laneAlpha * 0.34;
      g.font = `800 30px ${FONT_DISPLAY}`;
      g.fillStyle = '#FFE4C4';
      g.textAlign = 'center';
      g.fillText(fa ? 'سفارش بعدی…' : 'NEXT ORDER…', W / 2 + 120, sy + 8);
    }

    // ── Doneness meter ──
    const mx0 = 64;
    const mx1 = 836;
    const mw = mx1 - mx0;
    const my = y0 + h - 62;
    const mh = 26;
    const mapX = (v: number) => mx0 + (clamp(v, 0, BAR_MAX) / BAR_MAX) * mw;

    // label
    if (l.state === 'cooking') {
      g.font = `600 17px ${FONT_MONO}`;
      g.textAlign = 'center';
      g.fillStyle = 'rgba(190, 240, 160, 0.9)';
      g.fillText(fa ? 'عالی' : 'PERFECT', (mapX(PERFECT_LO) + mapX(PERFECT_HI)) / 2, my - 12);
    }

    rr(g, mx0, my, mw, mh, mh / 2);
    g.fillStyle = '#120806';
    g.fill();
    g.save();
    rr(g, mx0, my, mw, mh, mh / 2);
    g.clip();
    const zones: Array<[number, number, string]> = [
      [0, 0.42, '#4A2119'],
      [0.42, GOOD_LO, '#7C3B26'],
      [GOOD_LO, PERFECT_LO, '#D99B3C'],
      [PERFECT_LO, PERFECT_HI, hot ? '#96E878' : '#66B75A'],
      [PERFECT_HI, 1.0, '#D99B3C'],
      [1.0, BAR_MAX, '#24120D'],
    ];
    for (const [a, b, col] of zones) {
      g.fillStyle = col;
      g.fillRect(mapX(a), my, mapX(b) - mapX(a) + 0.6, mh);
    }
    // zone separators
    g.fillStyle = 'rgba(20, 8, 5, 0.5)';
    for (const v of [GOOD_LO, PERFECT_LO, PERFECT_HI, 1.0]) {
      g.fillRect(mapX(v) - 1, my, 2, mh);
    }
    // moving shine on perfect zone
    if (hot) {
      const shine = mapX(PERFECT_LO) + ((Math.sin(this.time * 9) + 1) / 2) * (mapX(PERFECT_HI) - mapX(PERFECT_LO));
      const sg = g.createLinearGradient(shine - 30, 0, shine + 30, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)');
      sg.addColorStop(0.5, 'rgba(255,255,255,0.45)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sg;
      g.fillRect(mapX(PERFECT_LO), my, mapX(PERFECT_HI) - mapX(PERFECT_LO), mh);
    }
    g.restore();
    rr(g, mx0, my, mw, mh, mh / 2);
    g.strokeStyle = 'rgba(255, 206, 150, 0.35)';
    g.lineWidth = 3;
    g.stroke();

    if (l.state === 'cooking') {
      const markerX = mapX(l.d);
      const markerColor = hot ? '#9BE38A' : l.d >= 1 ? '#FF6B4A' : l.d >= 0.9 ? '#FFB04A' : l.d >= GOOD_LO ? '#FFE08A' : '#FFEAD0';
      g.save();
      if (hot || l.d > 0.9) {
        g.shadowColor = markerColor;
        g.shadowBlur = 24;
      }
      g.beginPath();
      g.arc(markerX, my + mh / 2, 20, 0, Math.PI * 2);
      g.fillStyle = '#FFF7E8';
      g.fill();
      g.shadowBlur = 0;
      g.lineWidth = 5;
      g.strokeStyle = '#1B0C08';
      g.stroke();
      g.beginPath();
      g.arc(markerX, my + mh / 2, 9, 0, Math.PI * 2);
      g.fillStyle = markerColor;
      g.fill();
      g.restore();
    }

    g.restore(); // clip
    g.restore(); // lane alpha/slide
  }

  private drawFlame(g: CanvasRenderingContext2D, x: number, baseY: number, height: number): void {
    const w = height * 0.42;
    g.save();
    const grad = g.createLinearGradient(0, baseY, 0, baseY - height);
    grad.addColorStop(0, 'rgba(255, 98, 32, 0.85)');
    grad.addColorStop(0.55, 'rgba(255, 150, 44, 0.7)');
    grad.addColorStop(1, 'rgba(255, 220, 120, 0.0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x - w, baseY);
    g.bezierCurveTo(x - w * 1.1, baseY - height * 0.45, x - w * 0.2, baseY - height * 0.55, x, baseY - height);
    g.bezierCurveTo(x + w * 0.2, baseY - height * 0.55, x + w * 1.1, baseY - height * 0.45, x + w, baseY);
    g.closePath();
    g.fill();
    g.restore();
  }
}

function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const k = clamp(t, 0, 1);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * k)},${Math.round(A[1] + (B[1] - A[1]) * k)},${Math.round(A[2] + (B[2] - A[2]) * k)})`;
}
