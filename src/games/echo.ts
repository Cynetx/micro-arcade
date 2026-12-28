import type { GameContext, GameResult, MiniGame } from '../core/types';
import {clamp, easeOutBack, easeOutCubic, FONT_BODY, FONT_DISPLAY, FONT_MONO, hash2, heartPath, mulberry32, rgba, rr, starPath, TAU} from '../core/utils';
import { fmtNumber } from '../core/i18n';

const W = 900;
const BAT_X = 232;
const STEP = 22;
const REVEAL_TIME = 1.55;
const SPEED_PX_PER_M = 14;
const GRAVITY = 1900;
const FLAP_V = -545;
const FLAP_INTERVAL = 0.165;
const PING_INTERVAL = 0.44;
const PING_SPEED = 1080;
const PING_MAX = 1000;

interface Ping {
  worldX: number;
  y: number;
  r: number;
  prevR: number;
  maxR: number;
  strong: boolean;
}

interface Firefly {
  x: number;
  y: number;
  collected: boolean;
  revealUntil: number;
  phase: number;
  seed: number;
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
  kind: 'dot' | 'star' | 'shard';
  rot: number;
  vr: number;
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

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;
  phase: number;
  drift: number;
}

export class EchoGame implements MiniGame {
  private ctx: GameContext;
  private g: CanvasRenderingContext2D;
  private rng: () => number;
  private ph: number[] = [];

  private H = 1600;
  private C = 1430;
  private scroll = 0;
  private speed = 238;
  private time = 0;
  private started = false;
  private dying = false;
  private dyingT = 0;
  private ended = false;

  private y = 900;
  private vy = 0;
  private hearts = 3;
  private invuln = 0;
  private fireflies = 0;
  private pingsSent = 0;
  private hitShake = 0;
  private flash = 0;
  private flapT = 10;
  private wing = 0;

  private pointerHeld = false;
  private pointerId: number | null = null;
  private keyHeld = false;
  private nextFlapAt = 0;
  private nextPingAt = 0;
  private autoPilot = false;

  private pings: Ping[] = [];
  private reveal = new Map<number, number>();
  private firefliesList: Firefly[] = [];
  private nextFfX = 760;
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private stars: Star[] = [];
  private pruneAt = 0;
  private trail: Array<{ x: number; y: number; age: number }> = [];

  constructor(ctx: GameContext) {
    this.ctx = ctx;
    this.g = ctx.g;
    this.rng = mulberry32(ctx.seed ^ 0x4543484f);
    this.ph = [this.rng() * TAU, this.rng() * TAU, this.rng() * TAU, this.rng() * TAU, this.rng() * TAU];
    for (let i = 0; i < 80; i++) {
      this.stars.push({
        x: this.rng() * W,
        y: this.rng() * 2000,
        r: 1 + this.rng() * 2.4,
        a: 0.25 + this.rng() * 0.55,
        phase: this.rng() * TAU,
        drift: 0.15 + this.rng() * 0.35,
      });
    }
    this.layout();
    this.y = this.centerAt(BAT_X);
    this.wing = 0.2;
    void hash2;
  }

  private layout(): void {
    this.H = this.ctx.h;
    this.C = this.H - 170;
  }

  // ── Deterministic cave ─────────────────────────────────────────────────

  private centerAt(x: number): number {
    const C = this.C;
    return 170 + C * 0.52 + C * (0.062 * Math.sin(x * 0.00215 + this.ph[0]) + 0.033 * Math.sin(x * 0.0049 + this.ph[1]));
  }

  private halfGapAt(x: number): number {
    const C = this.C;
    const shrink = Math.min(1, x / 26000);
    const base = C * 0.205 * (1 - 0.2 * shrink);
    const variation = C * 0.03 * Math.sin(x * 0.0028 + this.ph[2]) + C * 0.017 * Math.sin(x * 0.0061 + this.ph[3]);
    const pinch = C * 0.048 * Math.pow(Math.max(0, Math.sin(x * 0.0042 + this.ph[4])), 10);
    return Math.max(C * 0.112, base + variation - pinch);
  }

  private boundsAt(x: number): { top: number; bot: number; jagTop: number; jagBot: number } {
    const c = this.centerAt(x);
    const h = this.halfGapAt(x);
    const k = Math.round(x / STEP);
    return {
      top: c - h,
      bot: c + h,
      jagTop: (hash2(k, 31) - 0.5) * 13,
      jagBot: (hash2(k, 67) - 0.5) * 13,
    };
  }

  // ── Input ──────────────────────────────────────────────────────────────

  pointerDown(_x: number, _y: number, id: number): void {
    if (this.dying || this.ended) return;
    this.autoPilot = false;
    this.pointerHeld = true;
    this.pointerId = id;
    if (!this.started) {
      this.startFlight();
    } else {
      this.tryFlap();
      this.tryPing();
    }
  }

  pointerMove(): void {
    /* steering is flap-only */
  }

  pointerUp(_x: number, _y: number, id: number): void {
    if (this.pointerId === id || this.pointerId === null) {
      this.pointerHeld = false;
      this.pointerId = null;
    }
  }

  keyDown(code: string): void {
    if (code === 'KeyB') {
      this.autoPilot = !this.autoPilot;
      if (this.autoPilot && !this.started) this.startFlight();
      return;
    }
    if (!['Space', 'ArrowUp', 'KeyW', 'Enter'].includes(code)) return;
    if (this.dying || this.ended) return;
    if (!this.started) {
      this.keyHeld = true;
      this.startFlight();
    } else {
      this.keyHeld = true;
      this.tryFlap();
      this.tryPing();
    }
  }

  keyUp(code: string): void {
    if (['Space', 'ArrowUp', 'KeyW', 'Enter'].includes(code)) this.keyHeld = false;
  }

  debugFinish(score?: number): void {
    if (score !== undefined) this.finalScoreOverride = Math.max(0, Math.round(score));
    this.finishRun();
  }

  private finalScoreOverride: number | null = null;

  private startFlight(): void {
    this.started = true;
    this.nextFlapAt = 0;
    this.nextPingAt = 0;
    this.vy = 0;
    this.tryFlap();
    this.tryPing();
  }

  private get held(): boolean {
    return this.pointerHeld || this.keyHeld;
  }

  private tryFlap(): void {
    if (this.time < this.nextFlapAt) return;
    this.nextFlapAt = this.time + FLAP_INTERVAL;
    this.vy = FLAP_V;
    this.flapT = 0;
    this.ctx.audio.noise(0.075, { vol: 0.045, type: 'bandpass', freq: 520, toFreq: 1250, q: 1.2 });
    this.ctx.audio.tone(240, 0.06, { type: 'sine', vol: 0.03, to: 330 });
  }

  private tryPing(force = false): void {
    if (!force && this.time < this.nextPingAt) return;
    this.nextPingAt = this.time + PING_INTERVAL;
    const worldX = this.scroll + BAT_X;
    const strong = true;
    this.pings.push({ worldX, y: this.y, r: 0, prevR: 0, maxR: PING_MAX, strong });
    if (this.pings.length > 6) this.pings.shift();
    this.pingsSent++;
    this.ctx.audio.sonar();
    this.flash = Math.max(this.flash, 0.12);
  }

  // ── Update ─────────────────────────────────────────────────────────────

  private update(dt: number): void {
    if (this.ended) return;
    this.time += dt;
    this.hitShake *= Math.exp(-dt * 8);
    this.flash = Math.max(0, this.flash - dt * 3);
    this.invuln = Math.max(0, this.invuln - dt);
    this.flapT += dt;

    if (this.dying) {
      this.dyingT += dt;
      this.vy = Math.min(1000, this.vy + GRAVITY * dt);
      this.y += this.vy * dt;
      this.updateEffects(dt);
      this.updatePings(dt, false);
      if (this.dyingT > 1.0) this.finishRun();
      return;
    }

    if (!this.started) {
      this.y = this.centerAt(BAT_X) + Math.sin(this.time * 2.1) * 16;
      this.updateEffects(dt);
      return;
    }

    // Steering: hold to repeatedly flap
    if (this.autoPilot) {
      const ahead = this.scroll + BAT_X + 240;
      const target = this.centerAt(ahead) + Math.sin(this.time * 2.2) * this.halfGapAt(ahead) * 0.12;
      const wantFlap = this.y > target + 4 && this.time >= this.nextFlapAt;
      if (wantFlap) {
        this.nextFlapAt = this.time;
        this.tryFlap();
      }
      if (this.time >= this.nextPingAt) this.nextPingAt = this.time;
    } else if (this.held && this.time >= this.nextFlapAt) {
      this.tryFlap();
    }
    if ((this.held || this.autoPilot) && this.time >= this.nextPingAt) {
      // auto-flaps send a softer echo pulse
      const worldX = this.scroll + BAT_X;
      this.pings.push({ worldX, y: this.y, r: 0, prevR: 0, maxR: PING_MAX, strong: false });
      if (this.pings.length > 6) this.pings.shift();
      this.nextPingAt = this.time + PING_INTERVAL;
      this.ctx.audio.tone(900, 0.18, { type: 'sine', vol: 0.028, to: 600 });
      this.ctx.audio.tone(900, 0.14, { type: 'sine', vol: 0.011, to: 600, delay: 0.13 });
    }

    // Physics
    this.vy = Math.min(900, this.vy + GRAVITY * dt);
    this.y += this.vy * dt;
    this.wing += dt * (this.vy < -80 ? 15 : 7);

    // Scroll and difficulty
    this.speed = 238 + Math.min(122, this.scroll / 210);
    this.scroll += this.speed * dt;

    // Keep fireflies stocked ahead
    while (this.nextFfX < this.scroll + 1900) {
      const fx = this.nextFfX;
      const c = this.centerAt(fx);
      const h = this.halfGapAt(fx);
      const off = (hash2(Math.round(fx), 5) - 0.5) * 1.15;
      this.firefliesList.push({
        x: fx,
        y: c + off * h,
        collected: false,
        revealUntil: 0,
        phase: this.rng() * TAU,
        seed: hash2(Math.round(fx), 9),
      });
      this.nextFfX += 390 + hash2(Math.round(fx), 13) * 160;
    }

    // Collision with the cave walls
    const wx = this.scroll + BAT_X;
    const b = this.boundsAt(wx);
    const margin = 24;
    const hitTop = this.y - margin < b.top + 2;
    const hitBot = this.y + margin > b.bot - 2;
    if ((hitTop || hitBot) && this.invuln <= 0) {
      this.hitWall(hitTop ? 1 : -1);
    }
    if (this.invuln > 0) {
      // Stay just inside the corridor while blinking.
      const minY = b.top + margin + 8;
      const maxY = b.bot - margin - 8;
      if (this.y < minY) {
        this.y = minY;
        if (this.vy < 0) this.vy = -120;
      }
      if (this.y > maxY) {
        this.y = maxY;
        if (this.vy > 0) this.vy = -220;
      }
    }
    this.y = clamp(this.y, 150, this.H - 30);

    // Firefly pickup
    for (const ff of this.firefliesList) {
      if (ff.collected) continue;
      const sx = ff.x - this.scroll;
      if (sx < -80 || sx > W + 80) continue;
      const d = Math.hypot(sx - BAT_X, ff.y - this.y);
      if (d < 54) {
        ff.collected = true;
        this.fireflies++;
        this.ctx.audio.bell(1318.5 + (this.fireflies % 4) * 80, 0.075);
        this.ctx.haptic('light');
        for (let i = 0; i < 14; i++) {
          const a = this.rng() * TAU;
          const sp = 60 + this.rng() * 170;
          this.particles.push({ x: sx, y: ff.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35 + this.rng() * 0.35, max: 0.7, size: 3 + this.rng() * 4, color: i % 3 === 0 ? '#FFF4C4' : '#FFD86B', kind: i % 2 === 0 ? 'star' : 'dot', rot: this.rng() * TAU, vr: (this.rng() - 0.5) * 9 });
        }
        this.floaters.push({ x: sx, y: ff.y - 26, text: `+${this.ctx.lang() === 'fa' ? fmtNumber(25, 'fa') : 25}`, color: '#FFE9A8', t: 0, dur: 0.75, size: 26 });
      }
    }

    this.updatePings(dt, true);
    this.updateEffects(dt);

    // trail
    this.trail.push({ x: BAT_X - 16, y: this.y + 4, age: 0 });
    for (const tr of this.trail) tr.age += dt;
    this.trail = this.trail.filter((tr) => tr.age < 0.35);
    if (this.trail.length > 30) this.trail.splice(0, this.trail.length - 30);

    // prune maps
    if (this.time >= this.pruneAt) {
      this.pruneAt = this.time + 1.2;
      for (const [k, until] of this.reveal) {
        if (k * STEP < this.scroll - 500 || until < this.time) this.reveal.delete(k);
      }
      if (this.firefliesList.length > 40) {
        this.firefliesList = this.firefliesList.filter((ff) => ff.x > this.scroll - 500);
      }
    }
  }

  private hitWall(dir: number): void {
    this.hearts--;
    this.invuln = 1.55;
    this.hitShake = 16;
    this.flash = 0.7;
    this.vy = dir > 0 ? 250 : -360;
    this.ctx.audio.thud(1.15);
    this.ctx.audio.error();
    this.ctx.audio.noise(0.16, { vol: 0.09, type: 'bandpass', freq: 380, q: 0.8 });
    this.ctx.haptic('error');
    for (let i = 0; i < 18; i++) {
      const a = this.rng() * TAU;
      const sp = 80 + this.rng() * 280;
      this.particles.push({ x: BAT_X, y: this.y + dir * 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + dir * 70, life: 0.35 + this.rng() * 0.4, max: 0.75, size: 4 + this.rng() * 6, color: i % 2 === 0 ? '#FFE8BD' : '#FF9E8A', kind: 'shard', rot: this.rng() * TAU, vr: (this.rng() - 0.5) * 14 });
    }
    this.floaters.push({ x: BAT_X + 20, y: this.y - 46, text: this.ctx.lang() === 'fa' ? 'آخ!' : 'OUCH!', color: '#FFB59E', t: 0, dur: 0.8, size: 36 });
    if (this.hearts <= 0) {
      this.hearts = 0;
      this.dying = true;
      this.dyingT = 0;
      this.ctx.audio.fail();
      this.ctx.haptic('error');
    }
  }

  resize(): void {
    const nh = this.ctx.h;
    if (Math.abs(nh - this.H) < 0.5) return;
    this.H = nh;
    this.C = nh - 170;
    if (!this.started) this.y = this.centerAt(BAT_X);
  }

  private updatePings(dt: number, reveal: boolean): void {
    for (let i = this.pings.length - 1; i >= 0; i--) {
      const p = this.pings[i];
      p.prevR = p.r;
      p.r = Math.min(p.maxR, p.r + PING_SPEED * dt);
      if (reveal && p.r > p.prevR) {
        const kLo = Math.floor((p.worldX - p.r - STEP) / STEP);
        const kHi = Math.ceil((p.worldX + p.r + STEP) / STEP);
        const until = this.time + REVEAL_TIME;
        for (let k = kLo; k <= kHi; k++) {
          const x = k * STEP;
          const b = this.boundsAt(x);
          const dx = x - p.worldX;
          const dTop = Math.hypot(dx, b.top - p.y);
          const dBot = Math.hypot(dx, b.bot - p.y);
          if ((dTop >= p.prevR && dTop <= p.r) || (dBot >= p.prevR && dBot <= p.r)) {
            const prev = this.reveal.get(k) ?? 0;
            if (until > prev) this.reveal.set(k, until);
          }
        }
        // Reveal nearby fireflies caught in this wave band
        for (const ff of this.firefliesList) {
          if (ff.collected) continue;
          if (Math.abs(ff.x - p.worldX) > p.r + 60) continue;
          const d = Math.hypot(ff.x - p.worldX, ff.y - p.y);
          if (d >= p.prevR && d <= p.r + 6) ff.revealUntil = Math.max(ff.revealUntil, until);
        }
      }
      if (p.r >= p.maxR) this.pings.splice(i, 1);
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
      p.vx *= Math.exp(-dt * 1.8);
      p.vy = p.vy * Math.exp(-dt * 1.8) + 90 * dt;
      p.rot += p.vr * dt;
    }
    if (this.particles.length > 180) this.particles.splice(0, this.particles.length - 180);
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter((f) => f.t < f.dur);
  }

  private liveScore(): number {
    return Math.floor(this.scroll / SPEED_PX_PER_M) + this.fireflies * 25;
  }

  private finishRun(): void {
    if (this.ended) return;
    this.ended = true;
    const fa = this.ctx.lang() === 'fa';
    const meters = Math.floor(this.scroll / SPEED_PX_PER_M);
    const finalScore = this.finalScoreOverride ?? this.liveScore() + this.hearts * 30;
    const stats: Array<{ label: { en: string; fa: string }; value: string }> = [
      { label: { en: 'Distance flown', fa: 'مسافت پرواز' }, value: `${fmtNumber(meters, fa ? 'fa' : 'en')} ${fa ? 'متر' : 'm'}` },
      { label: { en: 'Fireflies caught', fa: 'کرم‌های شب‌تاب' }, value: fmtNumber(this.fireflies, fa ? 'fa' : 'en') },
      { label: { en: 'Echo pings', fa: 'پژواک‌ها' }, value: fmtNumber(this.pingsSent, fa ? 'fa' : 'en') },
      { label: { en: 'Hearts left', fa: 'قلب‌های باقی‌مانده' }, value: fmtNumber(Math.max(0, this.hearts), fa ? 'fa' : 'en') },
    ];
    const result: GameResult = {
      score: finalScore,
      stats,
      meta: { meters, fireflies: this.fireflies, pings: this.pingsSent, hearts: this.hearts },
    };
    this.ctx.finish(result);
  }

  // ── Rendering ──────────────────────────────────────────────────────────

  frame(dt: number): void {
    this.update(dt);
    this.draw();
  }

  private draw(): void {
    const g = this.g;
    const H = this.H;
    const fa = this.ctx.lang() === 'fa';
    const now = this.time;

    g.save();
    if (this.hitShake > 0.3) g.translate((this.rng() - 0.5) * this.hitShake, (this.rng() - 0.5) * this.hitShake);

    // Deep night sky
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#050713');
    bg.addColorStop(0.48, '#0C1027');
    bg.addColorStop(1, '#0A0C1E');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Moon glow in the top-right (mostly hidden under the HUD strip)
    const moon = g.createRadialGradient(704, 300, 10, 704, 300, 300);
    moon.addColorStop(0, 'rgba(245, 206, 122, 0.18)');
    moon.addColorStop(0.45, 'rgba(150, 130, 190, 0.07)');
    moon.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = moon;
    g.fillRect(380, 0, 520, 660);
    g.beginPath();
    g.arc(704, 300, 58, 0, TAU);
    g.fillStyle = '#F5CE7A';
    g.fill();
    g.beginPath();
    g.arc(724, 286, 54, 0, TAU);
    g.fillStyle = '#0A0D20';
    g.fill();

    // Stars (slow parallax drift)
    for (const st of this.stars) {
      const sx = ((st.x - this.scroll * 0.045) % W + W) % W;
      const sy = ((st.y - this.time * 4 * st.drift) % (H + 40) + (H + 40)) % (H + 40) - 20;
      const tw = 0.6 + 0.4 * Math.sin(now * 1.8 + st.phase);
      g.fillStyle = `rgba(244, 230, 197, ${st.a * tw})`;
      g.beginPath();
      g.arc(sx, sy, st.r, 0, TAU);
      g.fill();
    }

    // Visible cave samples
    const k0 = Math.floor((this.scroll - STEP) / STEP);
    const k1 = Math.ceil((this.scroll + W + STEP) / STEP);
    const count = k1 - k0 + 1;
    const topPts: Array<{ x: number; y: number }> = [];
    const botPts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < count; i++) {
      const k = k0 + i;
      const xw = k * STEP;
      const sx = xw - this.scroll;
      const b = this.boundsAt(xw);
      topPts.push({ x: sx, y: b.top + b.jagTop });
      botPts.push({ x: sx, y: b.bot + b.jagBot });
    }

    // Faint aurora ribbon winding along the corridor (gives depth to the dark)
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 2; band++) {
      g.beginPath();
      for (let i = 0; i < count; i++) {
        const k = k0 + i;
        const c = this.centerAt(k * STEP);
        const y = c + Math.sin(k * 0.23 + now * 0.5 + band * 2.2) * this.C * 0.07 + (band === 0 ? -this.C * 0.045 : this.C * 0.06);
        if (i === 0) g.moveTo(topPts[i].x, y);
        else g.lineTo(topPts[i].x, y);
      }
      g.strokeStyle = band === 0 ? 'rgba(90, 130, 210, 0.07)' : 'rgba(142, 125, 242, 0.06)';
      g.lineWidth = 90;
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.stroke();
    }
    g.restore();

    // Rock masses
    g.fillStyle = '#05070F';
    g.beginPath();
    g.moveTo(-20, -20);
    for (const pt of topPts) g.lineTo(pt.x, pt.y);
    g.lineTo(W + 20, -20);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(-20, H + 20);
    for (const pt of botPts) g.lineTo(pt.x, pt.y);
    g.lineTo(W + 20, H + 20);
    g.closePath();
    g.fill();

    // Ghost outline so the corridor silhouette is barely readable even in silence
    g.strokeStyle = 'rgba(248, 231, 191, 0.1)';
    g.lineWidth = 3;
    g.lineJoin = 'round';
    for (const pts of [topPts, botPts]) {
      g.beginPath();
      pts.forEach((pt, i) => (i === 0 ? g.moveTo(pt.x, pt.y) : g.lineTo(pt.x, pt.y)));
      g.stroke();
    }

    // Echo-revealed rock boundaries (glowing cream contour segments)
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      for (const pts of [topPts, botPts]) {
        for (let i = 0; i < pts.length - 1; i++) {
          const k = k0 + i;
          const until = this.reveal.get(k);
          const until2 = this.reveal.get(k + 1);
          if (!until && !until2) continue;
          const u = Math.max(until ?? 0, until2 ?? 0);
          const fa2 = clamp((u - now) / REVEAL_TIME, 0, 1);
          if (fa2 <= 0) continue;
          const alpha = Math.pow(fa2, 0.55);
          g.beginPath();
          g.moveTo(pts[i].x, pts[i].y);
          g.lineTo(pts[i + 1].x, pts[i + 1].y);
          if (pass === 0) {
            g.strokeStyle = `rgba(245, 206, 122, ${alpha * 0.35})`;
            g.lineWidth = 16;
            g.shadowColor = '#F5CE7A';
            g.shadowBlur = 20;
          } else {
            g.strokeStyle = `rgba(255, 242, 214, ${alpha})`;
            g.lineWidth = 6;
            g.shadowBlur = 0;
          }
          g.stroke();
        }
      }
    }
    g.restore();

    // Stalactite / stalagmite teeth and lit speckles along revealed walls
    g.save();
    g.strokeStyle = 'rgba(255, 236, 198, 0.8)';
    g.lineWidth = 4;
    g.lineCap = 'round';
    for (let i = 0; i < topPts.length; i++) {
      const k = k0 + i;
      const until = this.reveal.get(k) ?? 0;
      const alpha = clamp((until - now) / REVEAL_TIME, 0, 1);
      if (alpha <= 0.05) continue;
      if (hash2(k, 77) > 0.55) {
        const len = 12 + hash2(k, 91) * 26;
        g.strokeStyle = `rgba(255, 236, 198, ${alpha * 0.85})`;
        g.beginPath();
        g.moveTo(topPts[i].x - 5, topPts[i].y + 1);
        g.lineTo(topPts[i].x + 3, topPts[i].y + len);
        g.lineTo(topPts[i].x + 9, topPts[i].y + 2);
        g.stroke();
        const len2 = 12 + hash2(k, 113) * 26;
        g.beginPath();
        g.moveTo(botPts[i].x - 5, botPts[i].y - 1);
        g.lineTo(botPts[i].x + 3, botPts[i].y - len2);
        g.lineTo(botPts[i].x + 9, botPts[i].y - 2);
        g.stroke();
      }
    }
    g.restore();

    // Fireflies
    for (const ff of this.firefliesList) {
      if (ff.collected) continue;
      const sx = ff.x - this.scroll;
      if (sx < -40 || sx > W + 40) continue;
      const lit = Math.max(clamp((ff.revealUntil - now) / REVEAL_TIME, 0, 1), 1 - clamp((sx - BAT_X) / 300, 0, 1));
      const tw = 0.72 + 0.28 * Math.sin(now * 4 + ff.phase);
      const bob = Math.sin(now * 2.2 + ff.phase) * 5;
      const sy = ff.y + bob;
      g.save();
      g.globalCompositeOperation = 'lighter';
      const gr = 16 + lit * 20;
      const halo = g.createRadialGradient(sx, sy, 0, sx, sy, gr);
      halo.addColorStop(0, `rgba(255, 225, 130, ${0.55 * (0.35 + lit * 0.65)})`);
      halo.addColorStop(1, 'rgba(255, 225, 130, 0)');
      g.fillStyle = halo;
      g.beginPath();
      g.arc(sx, sy, gr, 0, TAU);
      g.fill();
      g.restore();
      g.fillStyle = `rgba(255, 235, 166, ${0.45 + lit * 0.55})`;
      g.beginPath();
      g.arc(sx, sy, 6 + lit * 3, 0, TAU);
      g.fill();
      g.fillStyle = `rgba(255, 252, 235, ${0.55 + lit * 0.45})`;
      g.beginPath();
      g.arc(sx - 2, sy - 2, 2.4 + lit, 0, TAU);
      g.fill();
      if (lit > 0.4) {
        g.strokeStyle = `rgba(255, 225, 130, ${0.45 * tw * lit})`;
        g.lineWidth = 2.5;
        for (let r = 0; r < 4; r++) {
          const a = (r / 4) * TAU + now * 0.6;
          g.beginPath();
          g.moveTo(sx + Math.cos(a) * 12, sy + Math.sin(a) * 12);
          g.lineTo(sx + Math.cos(a) * 18, sy + Math.sin(a) * 18);
          g.stroke();
        }
      }
    }

    // Echo pings
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const p of this.pings) {
      const cx = p.worldX - this.scroll;
      const k = clamp(p.r / p.maxR, 0, 1);
      if (p.r > 4) {
        g.strokeStyle = `rgba(245, 206, 122, ${(1 - k) * (p.strong ? 0.55 : 0.32)})`;
        g.lineWidth = p.strong ? 5 : 3;
        g.beginPath();
        g.arc(cx, p.y, p.r, 0, TAU);
        g.stroke();
        if (p.strong) {
          g.strokeStyle = `rgba(255, 242, 214, ${(1 - k) * 0.22})`;
          g.lineWidth = 14;
          g.beginPath();
          g.arc(cx, p.y, Math.max(0, p.r - 12), 0, TAU);
          g.stroke();
        }
      }
    }
    g.restore();

    // Bat trail
    for (const tr of this.trail) {
      const k = 1 - tr.age / 0.35;
      g.fillStyle = `rgba(247, 231, 194, ${k * 0.14})`;
      g.beginPath();
      g.arc(tr.x, tr.y, 9 * k + 2, 0, TAU);
      g.fill();
    }

    // Bat
    if (!this.dying || this.dyingT < 1.2) {
      const blink = this.invuln > 0 && Math.floor(now * 18) % 2 === 0 ? 0.35 : 1;
      this.drawBat(g, BAT_X, this.y, 1, blink, this.dying ? this.dyingT * 5 : 0, !this.started);
    }

    // Particles
    for (const p of this.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      g.save();
      g.globalAlpha = Math.min(1, a * 1.6);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.color;
      if (p.kind === 'star') {
        starPath(g, 0, 0, p.size, p.size * 0.45, 4);
        g.fill();
      } else if (p.kind === 'shard') {
        g.beginPath();
        g.moveTo(-p.size, 0);
        g.lineTo(0, -p.size * 0.6);
        g.lineTo(p.size, 0);
        g.lineTo(0, p.size * 0.6);
        g.closePath();
        g.fill();
      } else {
        g.beginPath();
        g.arc(0, 0, p.size, 0, TAU);
        g.fill();
      }
      g.restore();
    }

    // Floating texts
    for (const f of this.floaters) {
      const k = clamp(f.t / f.dur, 0, 1);
      const pop = easeOutBack(clamp(f.t / 0.16, 0, 1));
      const alpha = k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1;
      g.save();
      g.globalAlpha = alpha;
      g.translate(f.x, f.y - easeOutCubic(k) * 34);
      g.scale(pop, pop);
      g.textAlign = 'center';
      g.font = `800 ${f.size}px ${FONT_DISPLAY}`;
      g.lineJoin = 'round';
      g.strokeStyle = '#050712';
      g.lineWidth = 8;
      g.strokeText(f.text, 0, 0);
      g.fillStyle = f.color;
      g.fillText(f.text, 0, 0);
      g.restore();
    }

    this.drawHud(g, fa);

    if (!this.started && !this.dying) this.drawStartPrompt(g, fa);

    // Bottom flight hint during the first seconds
    if (this.started && now < 8 && !this.dying) {
      const a = clamp((8 - now) / 1.5, 0, 1) * 0.8;
      g.save();
      g.globalAlpha = a;
      g.textAlign = 'center';
      g.font = `600 20px ${FONT_MONO}`;
      g.fillStyle = '#F8E7BF';
      g.fillText(fa ? 'نگه دار تا بال بزند · هر فشار یک پژواک می‌فرستد' : 'HOLD TO FLAP · EVERY PRESS SENDS AN ECHO', W / 2, H - 42);
      g.restore();
    }

    if (this.flash > 0.01) {
      g.fillStyle = `rgba(245, 206, 122, ${this.flash * 0.35})`;
      g.fillRect(0, 0, W, H);
    }
    g.restore();
  }

  private drawBat(g: CanvasRenderingContext2D, x: number, y: number, scale: number, alpha: number, rot: number, idle: boolean): void {
    g.save();
    g.globalAlpha *= alpha;
    g.translate(x, y);
    g.rotate(rot);
    g.scale(scale, scale);
    // glow around the bat
    const glow = g.createRadialGradient(0, 0, 4, 0, 0, 84);
    glow.addColorStop(0, 'rgba(245, 206, 122, 0.22)');
    glow.addColorStop(1, 'rgba(245, 206, 122, 0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(0, 0, 84, 0, TAU);
    g.fill();

    const wingPos = idle ? Math.sin(this.time * 3) * 0.35 : Math.sin(this.wing) * 0.65;
    // wings
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      g.rotate(wingPos * 0.55);
      g.beginPath();
      g.moveTo(10, -4);
      g.quadraticCurveTo(40, -46, 92, -30);
      g.quadraticCurveTo(76, -13, 80, 0);
      g.quadraticCurveTo(62, 10, 62, 24);
      g.quadraticCurveTo(44, 22, 34, 36);
      g.quadraticCurveTo(22, 28, 10, 22);
      g.closePath();
      g.fillStyle = '#E8C99B';
      g.fill();
      g.strokeStyle = '#0A0C1C';
      g.lineWidth = 5;
      g.lineJoin = 'round';
      g.stroke();
      // wing ribs
      g.strokeStyle = 'rgba(10, 12, 28, 0.55)';
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(16, 0);
      g.lineTo(80, -24);
      g.moveTo(16, 8);
      g.lineTo(62, 12);
      g.moveTo(14, 14);
      g.lineTo(38, 30);
      g.stroke();
      g.restore();
    }
    // ears
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 15, -18);
      g.lineTo(s * 21, -48);
      g.lineTo(s * 4, -26);
      g.closePath();
      g.fillStyle = '#F7E7C2';
      g.fill();
      g.strokeStyle = '#0A0C1C';
      g.lineWidth = 5;
      g.lineJoin = 'round';
      g.stroke();
    }
    // body
    g.beginPath();
    g.ellipse(0, 0, 24, 30, 0, 0, TAU);
    g.fillStyle = '#F7E7C2';
    g.fill();
    g.strokeStyle = '#0A0C1C';
    g.lineWidth = 5;
    g.stroke();
    // belly highlight
    g.beginPath();
    g.ellipse(-6, 4, 10, 14, -0.2, 0, TAU);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fill();
    // face
    g.fillStyle = '#0A0C1C';
    g.beginPath();
    g.arc(-8, -4, 4, 0, TAU);
    g.arc(8, -4, 4, 0, TAU);
    g.fill();
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.arc(-9, -5, 1.4, 0, TAU);
    g.arc(7, -5, 1.4, 0, TAU);
    g.fill();
    g.strokeStyle = '#0A0C1C';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, 5, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
    // little cheeks
    g.fillStyle = 'rgba(243, 157, 140, 0.65)';
    g.beginPath();
    g.arc(-13, 4, 4, 0, TAU);
    g.arc(13, 4, 4, 0, TAU);
    g.fill();
    g.restore();
  }

  private drawStartPrompt(g: CanvasRenderingContext2D, fa: boolean): void {
    const pulse = 1 + Math.sin(this.time * 4) * 0.04;
    const y = this.y + 200;
    g.save();
    g.translate(W / 2, y);
    g.scale(pulse, pulse);
    rr(g, -230, -46, 460, 92, 46);
    g.fillStyle = 'rgba(245, 206, 122, 0.94)';
    g.fill();
    g.strokeStyle = '#0A0C1C';
    g.lineWidth = 6;
    g.stroke();
    g.textAlign = 'center';
    g.fillStyle = '#12142B';
    g.font = `800 34px ${FONT_DISPLAY}`;
    g.fillText(fa ? 'نگه دار تا پرواز کنی' : 'HOLD TO FLY', 0, -3);
    g.font = `600 18px ${FONT_MONO}`;
    g.fillText(fa ? 'هر فشار یک پژواک می‌فرستد' : 'EVERY PRESS SENDS AN ECHO', 0, 26);
    g.restore();
    // pointing chevrons toward the bat
    g.save();
    g.strokeStyle = 'rgba(245, 206, 122, 0.75)';
    g.lineWidth = 5;
    g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const cy = y - 78 - i * 26 - ((this.time * 40) % 26);
      g.globalAlpha = 0.75 - i * 0.2;
      g.beginPath();
      g.moveTo(W / 2 - 16, cy + 12);
      g.lineTo(W / 2, cy);
      g.lineTo(W / 2 + 16, cy + 12);
      g.stroke();
    }
    g.restore();
  }

  private drawHud(g: CanvasRenderingContext2D, fa: boolean): void {
    // Top strip shade so the HUD stays readable over stars and rock
    const grad = g.createLinearGradient(0, 120, 0, 292);
    grad.addColorStop(0, 'rgba(5, 7, 19, 0.92)');
    grad.addColorStop(0.72, 'rgba(5, 7, 19, 0.72)');
    grad.addColorStop(1, 'rgba(5, 7, 19, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, 300);

    // Score
    g.save();
    g.textAlign = 'left';
    g.font = `500 21px ${FONT_MONO}`;
    g.fillStyle = 'rgba(245, 206, 122, 0.85)';
    g.fillText(fa ? 'امتیاز' : 'SCORE', 48, 188);
    g.font = `800 66px ${FONT_DISPLAY}`;
    g.fillStyle = '#FFF4DC';
    g.fillText(fmtNumber(this.liveScore(), fa ? 'fa' : 'en'), 44, 254);
    g.restore();

    // Center: distance
    const meters = Math.floor(this.scroll / SPEED_PX_PER_M);
    g.save();
    g.textAlign = 'center';
    g.font = `500 20px ${FONT_MONO}`;
    g.fillStyle = 'rgba(245, 206, 122, 0.85)';
    g.fillText(fa ? 'مسافت' : 'DISTANCE', 450, 188);
    g.font = `800 52px ${FONT_DISPLAY}`;
    g.fillStyle = '#FFF4DC';
    g.fillText(`${fmtNumber(meters, fa ? 'fa' : 'en')} ${fa ? 'متر' : 'm'}`, 450, 244);
    g.restore();

    // Fireflies count under distance
    g.save();
    g.font = `600 21px ${FONT_MONO}`;
    g.textAlign = 'center';
    g.fillStyle = '#FFE39A';
    g.fillText(`✦ ${fmtNumber(this.fireflies, fa ? 'fa' : 'en')} ${fa ? 'کرم شب‌تاب' : 'FIREFLIES'}`, 450, 280);
    g.restore();

    // Hearts
    for (let i = 0; i < 3; i++) {
      const hx = 848 - i * 50;
      const hy = 208;
      heartPath(g, hx, hy, 32);
      if (i < this.hearts) {
        g.fillStyle = '#F5CE7A';
        g.fill();
        g.strokeStyle = '#0A0C1C';
        g.lineWidth = 4;
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.beginPath();
        g.ellipse(hx - 7, hy - 9, 5, 3, -0.6, 0, TAU);
        g.fill();
      } else {
        g.strokeStyle = 'rgba(245, 206, 122, 0.3)';
        g.lineWidth = 4;
        g.stroke();
      }
    }
    g.save();
    g.textAlign = 'right';
    g.font = `600 19px ${FONT_MONO}`;
    g.fillStyle = '#F8E7BF';
    g.fillText(fa ? 'قلب‌ها' : 'HEARTS', 850, 262);
    g.restore();
  }
}
