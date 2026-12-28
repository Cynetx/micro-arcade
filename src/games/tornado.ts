import type { GameContext, GameResult, MiniGame } from '../core/types';
import {clamp, damp, easeOutBack, easeOutCubic, FONT_BODY, FONT_DISPLAY, FONT_MONO, mulberry32, rgba, rr, starPath, TAU} from '../core/utils';
import { fmtNumber } from '../core/i18n';

const W = 900;
const INK = '#17384B';
const TIME_LIMIT = 50;
const STAGE_H = 1600; // reference height used for background caching bounds

type ObjType = 'leaf' | 'flower' | 'cup' | 'duck' | 'balloon' | 'book' | 'chicken' | 'sheep' | 'bike' | 'mailbox' | 'tree' | 'car' | 'stall' | 'house' | 'ferris';

interface TObject {
  id: number;
  type: ObjType;
  x: number;
  y: number;
  r: number;
  need: number;
  grow: number;
  points: number;
  tier: number;
  eaten: boolean;
  variant: number;
  phase: number;
  bumpT: number;
  rot: number;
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
  kind: 'dot' | 'star' | 'leaf' | 'confetti';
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

interface Orbiter {
  type: ObjType;
  r: number;
  angle: number;
  dist: number;
  speed: number;
  life: number;
  max: number;
  variant: number;
}

interface TypeSpec {
  types: ObjType[];
  rMin: number;
  rMax: number;
  need: number;
  growMin: number;
  growMax: number;
  points: number;
  tier: number;
  count: number;
}

const SPECS: TypeSpec[] = [
  { types: ['leaf', 'flower', 'cup', 'duck'], rMin: 13, rMax: 17, need: 0, growMin: 3.4, growMax: 4.2, points: 8, tier: 0, count: 18 },
  { types: ['balloon', 'book', 'chicken'], rMin: 22, rMax: 28, need: 43, growMin: 3.9, growMax: 4.7, points: 22, tier: 1, count: 14 },
  { types: ['sheep', 'bike', 'mailbox'], rMin: 34, rMax: 42, need: 60, growMin: 4.7, growMax: 5.5, points: 52, tier: 2, count: 14 },
  { types: ['tree', 'car'], rMin: 48, rMax: 57, need: 84, growMin: 5.8, growMax: 6.5, points: 125, tier: 3, count: 9 },
  { types: ['stall'], rMin: 62, rMax: 70, need: 106, growMin: 6.4, growMax: 7.2, points: 220, tier: 4, count: 6 },
  { types: ['house'], rMin: 78, rMax: 88, need: 124, growMin: 11, growMax: 12.5, points: 320, tier: 5, count: 4 },
];

const SIZE_LABEL: Record<number, [string, string]> = {
  0: ['Leaf', 'برگ'],
  1: ['Balloon', 'بادکنک'],
  2: ['Sheep', 'گوسفند'],
  3: ['Car', 'ماشین'],
  4: ['Food stall', 'بساط خوراکی'],
  5: ['House', 'خانه'],
  6: ['Ferris wheel', 'چرخ‌فلک'],
};

export class TornadoGame implements MiniGame {
  private ctx: GameContext;
  private g: CanvasRenderingContext2D;
  private rng: () => number;
  private objects: TObject[] = [];
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private orbiters: Orbiter[] = [];

  private H = 1600;
  private playTop = 310;
  private playBottom = 1530;
  private ferrisY = 470;
  private startX = 450;
  private startY = 1320;

  private x = 450;
  private y = 1320;
  private vx = 0;
  private vy = 0;
  private R = 30;
  private targetX = 450;
  private targetY = 1320;
  private pointerActive = false;
  private pointerId: number | null = null;
  private keys = new Set<string>();
  private autoPilot = false;

  private score = 0;
  private timeLeft = TIME_LIMIT;
  private chain = 0;
  private chainTimer = 0;
  private bestChain = 1;
  private eatenCount = 0;
  private maxTier = 0;
  private bumpCooldown = 0;
  private shake = 0;
  private flash = 0;
  private finale = false;
  private finaleT = 0;
  private timeBonus = 0;
  private ended = false;
  private time = 0;
  private objCount = 0;

  private bgCanvas: HTMLCanvasElement | null = null;
  private bgH = 0;

  constructor(ctx: GameContext) {
    this.ctx = ctx;
    this.g = ctx.g;
    this.rng = mulberry32(ctx.seed ^ 0x54524e44);
    this.layout();
    this.buildObjects();
    this.targetX = this.x;
    this.targetY = this.y;
  }

  // ── Setup ──────────────────────────────────────────────────────────────

  private layout(): void {
    this.H = this.ctx.h;
    this.playTop = 300;
    this.playBottom = this.H - 64;
    const cy = (this.playTop + this.playBottom) / 2;
    this.ferrisY = this.playTop + 156;
    this.startX = 450;
    this.startY = Math.min(this.playBottom - 150, cy + Math.min(360, (this.playBottom - this.playTop) * 0.28));
    this.x = clamp(this.x, 70, 830);
    this.y = clamp(this.y, this.playTop + 44, this.playBottom - 44);
  }

  private addObject(type: ObjType, x: number, y: number, r: number, need: number, grow: number, points: number, tier: number, variant: number): void {
    this.objects.push({
      id: this.objCount++,
      type,
      x,
      y,
      r,
      need,
      grow,
      points,
      tier,
      eaten: false,
      variant,
      phase: this.rng() * TAU,
      bumpT: 0,
      rot: 0,
    });
  }

  private tooClose(x: number, y: number, r: number, pad: number): boolean {
    if (x < 54 + r || x > W - 54 - r || y < this.playTop + 20 + r || y > this.playBottom - 20 - r) return true;
    // Placed objects need a little breathing room so the map stays readable.
    for (const o of this.objects) {
      const d = Math.hypot(o.x - x, o.y - y);
      const limit = (o.r + r) * 0.82 + pad;
      if (d < limit) return true;
    }
    // keep the pond clear
    if (Math.hypot(x - 158, y - (this.playTop + (this.playBottom - this.playTop) * 0.44)) < 126 + r * 0.6) return true;
    return false;
  }

  private buildObjects(): void {
    this.objects = [];
    this.objCount = 0;
    const spanY = this.playBottom - this.playTop;
    const cx = 450;
    const cy = (this.playTop + this.playBottom) / 2;

    // Finale: the Ferris wheel at the fairground (top centre).
    this.addObject('ferris', cx, this.ferrisY, 96, 145, 0, 600, 6, 0);

    // A handful of guaranteed near-start snacks so the first seconds feel great.
    const starterTypes: Array<[ObjType, number, number]> = [
      ['leaf', -112, 48],
      ['flower', 104, 36],
      ['cup', 24, -104],
      ['duck', -58, -128],
      ['leaf', 128, -74],
    ];
    for (const [type, dx, dy] of starterTypes) {
      this.addObject(type, clamp(this.startX + dx, 70, 830), clamp(this.startY + dy, this.playTop + 50, this.playBottom - 50), 14 + this.rng() * 3, 0, 3.5 + this.rng() * 0.6, 8, 0, Math.floor(this.rng() * 4));
    }

    for (let si = 0; si < SPECS.length; si++) {
      const spec = SPECS[si];
      const remaining = spec.count - (si === 0 ? starterTypes.length : 0);
      for (let n = 0; n < remaining; n++) {
        const type = spec.types[Math.floor(this.rng() * spec.types.length)];
        const r = spec.rMin + this.rng() * (spec.rMax - spec.rMin);
        const grow = spec.growMin + this.rng() * (spec.growMax - spec.growMin);
        let placed = false;
        for (let attempt = 0; attempt < 140 && !placed; attempt++) {
          let x: number;
          let y: number;
          if (si === 0) {
            // Remaining small bits are scattered around the start and middle of town.
            const a = this.rng() * TAU;
            const d = 150 + this.rng() * Math.min(430, spanY * 0.36);
            x = this.startX + Math.cos(a) * d;
            y = this.startY + Math.sin(a) * d * 0.9;
          } else if (si >= 4) {
            // Bigger pieces live toward the edges and the fairground.
            x = 90 + this.rng() * (W - 180);
            y = this.playTop + 40 + this.rng() * spanY;
          } else {
            x = 80 + this.rng() * (W - 160);
            y = this.playTop + 30 + this.rng() * (spanY - 30);
          }
          if (this.tooClose(x, y, r, 6)) continue;
          // distance from start should be reasonable for early tiers
          const ds = Math.hypot(x - this.startX, y - this.startY);
          if (si === 1 && ds < 90) continue;
          if (si === 2 && ds < 140) continue;
          this.addObject(type, x, y, r, spec.need, grow, spec.points, spec.tier, Math.floor(this.rng() * 5));
          placed = true;
        }
        if (!placed) {
          // Deterministic fallback grid point (keeps object counts stable).
          for (let k = 0; k < 60 && !placed; k++) {
            const gx = 100 + ((k * 137 + si * 53) % 700);
            const gy = this.playTop + 70 + ((k * 211 + si * 97) % Math.max(100, spanY - 140));
            if (!this.tooClose(gx, gy, r, 2)) {
              this.addObject(type, gx, gy, r, spec.need, grow, spec.points, spec.tier, Math.floor(this.rng() * 5));
              placed = true;
            }
          }
        }
      }
    }
    void cx;
    void cy;
    // Keep the fairground wheel area reasonably clear around the finale.
    this.objects = this.objects.filter((o) => o.type === 'ferris' || Math.hypot(o.x - this.startX, o.y - this.startY) > 76);
  }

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
    const rng = mulberry32((this.ctx.seed ^ 0x6d6170) >>> 0);
    const top = this.playTop;
    const bottom = this.playBottom;
    const cy = (top + bottom) / 2;
    const fairX = 450;
    const fairY = this.ferrisY;

    // Meadow
    const grass = b.createLinearGradient(0, 0, 0, H);
    grass.addColorStop(0, '#B9E5A7');
    grass.addColorStop(0.55, '#A9DA99');
    grass.addColorStop(1, '#9FD090');
    b.fillStyle = grass;
    b.fillRect(0, 0, W, H);
    // Mowing stripes
    for (let i = 0; i < 14; i++) {
      if (i % 2 === 0) {
        b.fillStyle = 'rgba(255,255,255,0.07)';
        b.fillRect(0, (H / 14) * i, W, H / 14);
      }
    }

    // Scattered meadow details (tiny non-collectible flowers and tufts)
    for (let i = 0; i < 160; i++) {
      const x = rng() * W;
      const y = rng() * H;
      if (y < 160) continue;
      b.strokeStyle = 'rgba(45, 104, 80, 0.22)';
      b.lineWidth = 2.5;
      b.lineCap = 'round';
      b.beginPath();
      b.moveTo(x, y);
      b.lineTo(x - 4, y - 8);
      b.moveTo(x, y);
      b.lineTo(x + 4, y - 7);
      b.stroke();
      if (i % 5 === 0) {
        b.fillStyle = i % 10 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(255,205,220,0.6)';
        b.beginPath();
        b.arc(x + 6, y - 8, 3.2, 0, TAU);
        b.fill();
      }
    }

    // Paths / roads
    b.lineJoin = 'round';
    b.lineCap = 'round';
    const roadPath = () => {
      b.beginPath();
      b.moveTo(450, bottom + 20);
      b.bezierCurveTo(450, bottom - 130, 250, bottom - 240, 250, cy + 120);
      b.bezierCurveTo(250, cy - 20, 640, cy + 20, 640, cy - 150);
      b.bezierCurveTo(640, fairY + 250, 520, fairY + 220, 470, fairY + 170);
    };
    b.strokeStyle = INK;
    b.lineWidth = 82;
    roadPath();
    b.stroke();
    b.strokeStyle = '#F5E6C8';
    b.lineWidth = 68;
    roadPath();
    b.stroke();
    b.strokeStyle = '#FFFFFF';
    b.lineWidth = 5;
    b.setLineDash([18, 22]);
    roadPath();
    b.stroke();
    b.setLineDash([]);

    // Cross street
    b.beginPath();
    b.moveTo(-20, cy + 150);
    b.bezierCurveTo(200, cy + 90, 300, cy + 70, 450, cy + 68);
    b.bezierCurveTo(620, cy + 64, 720, cy + 96, 930, cy + 170);
    b.strokeStyle = INK;
    b.lineWidth = 64;
    b.stroke();
    b.strokeStyle = '#F5E6C8';
    b.lineWidth = 52;
    b.stroke();

    // Pond
    const pondX = 158;
    const pondY = top + (bottom - top) * 0.44;
    b.beginPath();
    b.ellipse(pondX, pondY, 112, 78, -0.25, 0, TAU);
    b.fillStyle = INK;
    b.fill();
    b.beginPath();
    b.ellipse(pondX, pondY, 106, 72, -0.25, 0, TAU);
    b.fillStyle = '#8CD5EE';
    b.fill();
    b.strokeStyle = 'rgba(255,255,255,0.65)';
    b.lineWidth = 5;
    b.beginPath();
    b.ellipse(pondX - 12, pondY - 8, 62, 36, -0.3, 3.6, 5.6);
    b.stroke();
    b.beginPath();
    b.arc(pondX + 24, pondY + 20, 22, 0.2, 2.9);
    b.stroke();
    // lily pads
    b.fillStyle = '#57AE6A';
    for (const [dx, dy, rr0] of [
      [-50, 24, 17],
      [36, -28, 13],
    ] as const) {
      b.beginPath();
      b.ellipse(pondX + dx, pondY + dy, rr0, rr0 * 0.68, 0.3, 0.2, TAU - 0.1);
      b.lineTo(pondX + dx, pondY + dy);
      b.fill();
    }

    // Fairground (top centre)
    b.save();
    // striped ground circle
    for (let i = 0; i < 28; i++) {
      const a0 = (i / 28) * TAU;
      const a1 = ((i + 1) / 28) * TAU;
      b.beginPath();
      b.moveTo(fairX, fairY);
      b.arc(fairX, fairY, 252, a0, a1);
      b.closePath();
      b.fillStyle = i % 2 === 0 ? 'rgba(255, 246, 226, 0.62)' : 'rgba(255, 205, 196, 0.45)';
      b.fill();
    }
    b.strokeStyle = 'rgba(23, 56, 75, 0.32)';
    b.lineWidth = 5;
    b.setLineDash([10, 16]);
    b.beginPath();
    b.arc(fairX, fairY, 238, 0, TAU);
    b.stroke();
    b.setLineDash([]);
    b.restore();

    // Start plaza (bottom)
    b.beginPath();
    b.arc(this.startX, this.startY, 112, 0, TAU);
    b.fillStyle = INK;
    b.fill();
    b.beginPath();
    b.arc(this.startX, this.startY, 104, 0, TAU);
    b.fillStyle = '#F6E7CA';
    b.fill();
    b.strokeStyle = 'rgba(23,56,75,0.28)';
    b.lineWidth = 4;
    b.setLineDash([8, 12]);
    b.beginPath();
    b.arc(this.startX, this.startY, 76, 0, TAU);
    b.stroke();
    b.setLineDash([]);

    // Static park trees hugging the edges (decorative, outside the playfield)
    const trees: Array<[number, number, number]> = [
      [22, top + 60, 34],
      [874, top + 90, 38],
      [26, cy + 240, 40],
      [878, cy + 190, 34],
      [58, bottom + 6, 36],
      [842, bottom + 2, 40],
      [254, bottom + 24, 30],
      [650, bottom + 24, 32],
      [890, fairY + 260, 36],
      [14, fairY + 280, 30],
    ];
    for (const [tx, ty, tr] of trees) {
      b.fillStyle = 'rgba(23,56,75,0.16)';
      b.beginPath();
      b.ellipse(tx + 6, ty + 12, tr * 0.9, tr * 0.6, 0, 0, TAU);
      b.fill();
      b.fillStyle = '#57AE6A';
      b.strokeStyle = INK;
      b.lineWidth = 5;
      for (const [ox, oy, k] of [
        [-0.45, 0.12, 0.66],
        [0.45, 0.12, 0.66],
        [0, -0.4, 0.78],
        [0, 0.15, 0.72],
      ] as const) {
        b.beginPath();
        b.arc(tx + ox * tr, ty + oy * tr, tr * k, 0, TAU);
        b.fill();
        b.stroke();
      }
    }

    // Fair bunting across the top (behind HUD)
    b.strokeStyle = 'rgba(23,56,75,0.45)';
    b.lineWidth = 3;
    b.beginPath();
    b.moveTo(70, 170);
    b.quadraticCurveTo(450, 236, 830, 170);
    b.stroke();
    const flagColors = ['#E95736', '#F4C95D', '#2F7D62', '#3E8EC4', '#F39D8C'];
    for (let i = 0; i < 15; i++) {
      const t = i / 14;
      const fx = 70 + t * 760;
      const fy = 170 + Math.sin(t * Math.PI) * 33;
      b.fillStyle = flagColors[i % flagColors.length];
      b.strokeStyle = INK;
      b.lineWidth = 2.5;
      b.beginPath();
      b.moveTo(fx - 12, fy);
      b.lineTo(fx + 12, fy);
      b.lineTo(fx, fy + 26);
      b.closePath();
      b.fill();
      b.stroke();
    }
  }

  // ── Input ──────────────────────────────────────────────────────────────

  pointerDown(x: number, y: number, id: number): void {
    this.autoPilot = false;
    this.pointerActive = true;
    this.pointerId = id;
    this.targetX = x;
    this.targetY = y;
  }

  pointerMove(x: number, y: number, id: number): void {
    if (!this.pointerActive || id !== this.pointerId) return;
    this.targetX = x;
    this.targetY = y;
  }

  pointerUp(_x: number, _y: number, id: number): void {
    if (id === this.pointerId) {
      this.pointerActive = false;
      this.pointerId = null;
    }
  }

  keyDown(code: string): void {
    if (code === 'KeyB') {
      // QA / attract-mode autopilot (undocumented shortcut).
      this.autoPilot = !this.autoPilot;
      return;
    }
    this.keys.add(code);
  }

  keyUp(code: string): void {
    this.keys.delete(code);
  }

  debugFinish(score?: number): void {
    if (score !== undefined) this.score = Math.max(0, Math.round(score));
    this.ended = true;
    const result: GameResult = {
      score: this.score,
      stats: this.buildStats(),
      meta: { swallowed: this.eatenCount, bestChain: this.bestChain },
    };
    this.ctx.finish(result);
  }

  resize(): void {
    const nh = this.ctx.h;
    if (Math.abs(nh - this.H) < 0.5) return;
    this.layout();
    // Positions were generated for the previous map height; rebuild deterministically.
    this.buildObjects();
    this.bgCanvas = null;
  }

  // ── Simulation ─────────────────────────────────────────────────────────

  private update(dt: number): void {
    if (this.ended) return;
    this.time += dt;
    this.shake *= Math.exp(-dt * 8);
    this.flash = Math.max(0, this.flash - dt * 2.6);
    this.updateParticles(dt);
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter((f) => f.t < f.dur);

    if (this.finale) {
      this.finaleT += dt;
      this.updateOrbiters(dt);
      // keep spinning in place for the celebration
      this.vx = damp(this.vx, 0, 6, dt);
      this.vy = damp(this.vy, 0, 6, dt);
      this.x = clamp(this.x + this.vx * dt, 70, 830);
      this.y = clamp(this.y + this.vy * dt, this.playTop + 44, this.playBottom - 44);
      if (this.finaleT > 1.6) this.finish(true);
      return;
    }

    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.finish(false);
      return;
    }
    if (this.chain > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) this.chain = 0;
    }
    this.bumpCooldown = Math.max(0, this.bumpCooldown - dt);

    // Steering
    let desiredX = 0;
    let desiredY = 0;
    const keyX = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const keyY = (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) - (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0);
    if (this.autoPilot) {
      const goal = this.pickGoal();
      if (goal) {
        this.targetX = goal.x;
        this.targetY = goal.y;
        const dx = goal.x - this.x;
        const dy = goal.y - this.y;
        const d = Math.hypot(dx, dy) || 1;
        desiredX = (dx / d) * 470;
        desiredY = (dy / d) * 470;
      }
    } else if (this.pointerActive) {
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const sp = Math.min(470, d * 10);
        desiredX = (dx / d) * sp;
        desiredY = (dy / d) * sp;
      }
    }
    if (keyX !== 0 || keyY !== 0) {
      const len = Math.hypot(keyX, keyY) || 1;
      desiredX = (keyX / len) * 470;
      desiredY = (keyY / len) * 470;
    }
    this.vx = damp(this.vx, desiredX, 11, dt);
    this.vy = damp(this.vy, desiredY, 11, dt);
    this.x = clamp(this.x + this.vx * dt, 68, W - 68);
    this.y = clamp(this.y + this.vy * dt, this.playTop + 46, this.playBottom - 46);

    // Pickup / bump checks
    for (const o of this.objects) {
      if (o.eaten) continue;
      if (o.bumpT > 0) o.bumpT -= dt;
      const dx = o.x - this.x;
      const dy = o.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > this.R + o.r * 0.62) continue;
      if (this.R + 0.001 >= o.need) {
        this.consume(o, dx, dy);
        if (this.finale) break;
      } else if (this.bumpCooldown <= 0) {
        this.bump(o);
      }
    }
    this.updateOrbiters(dt);

    // Chasing goal fallback when autoPilot has no target
    if (this.autoPilot && !this.pickGoal()) {
      // nothing edible left (unlikely) — just swirl in place
      this.vx = 0;
      this.vy = 0;
    }
  }

  private pickGoal(): TObject | null {
    let best: TObject | null = null;
    let bestScore = Infinity;
    for (const o of this.objects) {
      if (o.eaten) continue;
      if (this.R < o.need) continue;
      // prefer nearby objects, with a slight bias to the finale once available
      let d = Math.hypot(o.x - this.x, o.y - this.y);
      if (o.type === 'ferris') d -= 220;
      if (o.tier >= 1) d *= 0.86;
      if (d < bestScore) {
        bestScore = d;
        best = o;
      }
    }
    return best;
  }

  private bump(o: TObject): void {
    o.bumpT = 0.5;
    this.bumpCooldown = 0.42;
    this.shake = Math.max(this.shake, 3.5);
    this.ctx.audio.thud(0.8 + Math.min(0.5, o.r / 220));
    this.ctx.haptic('light');
    this.floaters.push({
      x: o.x,
      y: o.y - o.r - 12,
      text: this.ctx.lang() === 'fa' ? `بزرگ‌تر شو! ${Math.ceil(o.need)}` : `TOO BIG · NEED ${Math.ceil(o.need)}`,
      color: '#FFF6E0',
      t: 0,
      dur: 0.9,
      size: 21,
    });
  }

  private consume(o: TObject, dx: number, dy: number): void {
    o.eaten = true;
    this.chain = this.chainTimer > 0 ? Math.min(5, this.chain + 1) : 1;
    this.chainTimer = 1.3;
    this.bestChain = Math.max(this.bestChain, this.chain);
    const mult = this.chain;
    const pts = o.points * mult;
    this.score += pts;
    this.eatenCount++;
    this.maxTier = Math.max(this.maxTier, o.tier);
    const fa = this.ctx.lang() === 'fa';
    this.floaters.push({
      x: o.x,
      y: o.y - o.r - 8,
      text: `+${fa ? fmtNumber(pts, 'fa') : pts}${mult > 1 ? `  ×${fa ? fmtNumber(mult, 'fa') : mult}` : ''}`,
      color: mult >= 3 ? '#FFE36E' : '#FFF7E6',
      t: 0,
      dur: 0.95,
      size: o.tier >= 4 ? 38 : o.tier >= 2 ? 32 : 26,
    });
    // visual burst
    const colors = ['#FFF3C4', '#FFD25E', '#FF8A5B', '#8AD2F0', '#B7E0A2', '#FFFFFF'];
    const count = 6 + Math.min(30, o.tier * 5 + mult);
    for (let i = 0; i < count; i++) {
      const a = this.rng() * TAU;
      const sp = 80 + this.rng() * (140 + o.tier * 45);
      this.particles.push({
        x: o.x + (this.rng() - 0.5) * o.r,
        y: o.y + (this.rng() - 0.5) * o.r,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 0.45 + this.rng() * 0.5,
        max: 0.95,
        size: 4 + this.rng() * (5 + o.tier),
        color: colors[Math.floor(this.rng() * colors.length)],
        kind: this.rng() > 0.45 ? 'confetti' : 'dot',
        rot: this.rng() * TAU,
        vr: (this.rng() - 0.5) * 14,
        gravity: 110,
      });
    }
    // item orbits the storm for a moment before disappearing
    this.orbiters.push({
      type: o.type,
      r: o.r,
      angle: Math.atan2(dy, dx),
      dist: this.R * 0.8,
      speed: 5 + this.rng() * 2.5,
      life: 0,
      max: 0.95,
      variant: o.variant,
    });
    // growth
    this.R = Math.min(182, this.R + o.grow);
    this.shake = Math.max(this.shake, 2 + o.tier * 1.7);
    if (o.tier >= 4) this.flash = Math.max(this.flash, 0.35);

    // audio & haptics by size
    const pitch = 1.55 - o.tier * 0.13;
    this.ctx.audio.pop(pitch);
    if (o.tier >= 2) this.ctx.audio.thud(0.55 + o.tier * 0.12);
    if (mult > 1) this.ctx.audio.tone(640 + mult * 110, 0.08, { type: 'triangle', vol: 0.045, delay: 0.02 });
    this.ctx.haptic(o.tier >= 5 ? 'heavy' : o.tier >= 3 ? 'medium' : 'light');

    if (o.type === 'ferris') {
      this.startFinale();
    }
  }

  private startFinale(): void {
    this.finale = true;
    this.finaleT = 0;
    this.flash = 1;
    this.shake = 16;
    this.targetX = this.x;
    this.targetY = this.y;
    this.timeBonus = Math.round(this.timeLeft * 10);
    this.score += this.timeBonus;
    const fa = this.ctx.lang() === 'fa';
    this.floaters.push({
      x: W / 2,
      y: this.ferrisY + 120,
      text: fa ? `شهر را بلعیدی! +${fmtNumber(this.timeBonus, 'fa')}` : `TOWN SWALLOWED! +${this.timeBonus}`,
      color: '#FFE36E',
      t: 0,
      dur: 1.6,
      size: 46,
    });
    for (let i = 0; i < 90; i++) {
      const a = this.rng() * TAU;
      const sp = 120 + this.rng() * 520;
      this.particles.push({
        x: W / 2 + (this.rng() - 0.5) * 300,
        y: this.ferrisY + (this.rng() - 0.5) * 200,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 80,
        life: 0.9 + this.rng() * 0.9,
        max: 1.8,
        size: 6 + this.rng() * 10,
        color: ['#FFE36E', '#FF8A5B', '#8AD2F0', '#FFF3C4', '#2F7D62', '#F39D8C'][i % 6],
        kind: 'confetti',
        rot: this.rng() * TAU,
        vr: (this.rng() - 0.5) * 16,
        gravity: 150,
      });
    }
    this.ctx.audio.success();
    this.ctx.audio.bell(1046.5, 0.08, 0.1);
    this.ctx.audio.whoosh();
    this.ctx.haptic('success');
  }

  private updateOrbiters(dt: number): void {
    for (let i = this.orbiters.length - 1; i >= 0; i--) {
      const ob = this.orbiters[i];
      ob.life += dt;
      ob.angle += ob.speed * dt;
      ob.dist = Math.max(8, ob.dist * (1 - dt * 0.45));
      if (ob.life >= ob.max) this.orbiters.splice(i, 1);
    }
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
      p.vx *= Math.exp(-dt * 1.5);
      p.vy = p.vy * Math.exp(-dt * 1.5) + p.gravity * dt;
      p.rot += p.vr * dt;
    }
    if (this.particles.length > 320) this.particles.splice(0, this.particles.length - 320);
  }

  private buildStats(): Array<{ label: { en: string; fa: string }; value: string }> {
    const fa = this.ctx.lang() === 'fa';
    const swallow = this.finale;
    const big = SIZE_LABEL[this.maxTier];
    return [
      { label: { en: 'Town swallowed', fa: 'بلعیدن شهر' }, value: swallow ? (fa ? 'بله!' : 'YES!') : fa ? 'هنوز نه' : 'NOT YET' },
      { label: { en: 'Biggest snack', fa: 'بزرگ‌ترین لقمه' }, value: big ? (fa ? big[1] : big[0]) : '—' },
      { label: { en: 'Best chain', fa: 'بهترین زنجیره' }, value: `×${fmtNumber(this.bestChain, fa ? 'fa' : 'en')}` },
      { label: { en: 'Things swallowed', fa: 'تعداد بلعیده‌شده' }, value: fmtNumber(this.eatenCount, fa ? 'fa' : 'en') },
    ];
  }

  private finish(swallowed: boolean): void {
    if (this.ended) return;
    this.ended = true;
    const fa = this.ctx.lang() === 'fa';
    const result: GameResult = {
      score: this.score,
      stats: this.buildStats(),
      meta: {
        swallowed,
        objects: this.eatenCount,
        bestChain: this.bestChain,
        peakSize: Math.round(this.R),
        ferris: swallowed,
        timeBonus: this.timeBonus,
        cap: this.finale,
      },
    };
    void fa;
    this.ctx.finish(result);
  }

  // ── Frame / drawing ────────────────────────────────────────────────────

  frame(dt: number): void {
    this.update(dt);
    this.ensureBackground();
    this.draw();
  }

  private draw(): void {
    const g = this.g;
    const H = this.H;
    const fa = this.ctx.lang() === 'fa';

    g.save();
    if (this.shake > 0.3) g.translate((this.rng() - 0.5) * this.shake, (this.rng() - 0.5) * this.shake);

    if (this.bgCanvas) g.drawImage(this.bgCanvas, 0, 0, W, H);
    else {
      g.fillStyle = '#B4E1A2';
      g.fillRect(0, 0, W, H);
    }

    // Soft vignette so HUD text stays readable
    const vg = g.createLinearGradient(0, 0, 0, 310);
    vg.addColorStop(0, 'rgba(16, 46, 62, 0.34)');
    vg.addColorStop(0.72, 'rgba(16, 46, 62, 0.12)');
    vg.addColorStop(1, 'rgba(16, 46, 62, 0)');
    g.fillStyle = vg;
    g.fillRect(0, 0, W, 310);
    const bg2 = g.createLinearGradient(0, H - 140, 0, H);
    bg2.addColorStop(0, 'rgba(16, 46, 62, 0)');
    bg2.addColorStop(1, 'rgba(16, 46, 62, 0.34)');
    g.fillStyle = bg2;
    g.fillRect(0, H - 140, W, 140);

    // Target cursor when dragging
    if (this.pointerActive && !this.finale) {
      const d = Math.hypot(this.targetX - this.x, this.targetY - this.y);
      if (d > 16) {
        g.save();
        g.strokeStyle = 'rgba(255,255,255,0.75)';
        g.lineWidth = 4;
        g.setLineDash([7, 8]);
        g.beginPath();
        g.arc(this.targetX, this.targetY, 20 + Math.sin(this.time * 7) * 3, 0, TAU);
        g.stroke();
        g.restore();
      }
    }

    // Sort objects a little by size so bigger set pieces sit above small clutter.
    const sorted = [...this.objects].filter((o) => !o.eaten).sort((a, b) => a.tier - b.tier);
    // draw small items first, then finale and tornado on top
    for (const o of sorted) if (o.type !== 'ferris') this.drawObject(g, o);
    // warning badges for things that are still too big
    for (const o of sorted) {
      if (o.eaten || o.need <= 0) continue;
      if (this.R >= o.need) continue;
      const dist = Math.hypot(o.x - this.x, o.y - this.y);
      if (dist < 230) this.drawNeedBadge(g, o);
    }
    const ferris = sorted.find((o) => o.type === 'ferris');
    if (ferris) this.drawObject(g, ferris);

    // Orbiters spiral into the tornado
    for (const ob of this.orbiters) {
      const k = ob.life / ob.max;
      const px = this.x + Math.cos(ob.angle) * (this.R * 0.55 + ob.dist);
      const py = this.y + Math.sin(ob.angle) * (this.R * 0.55 + ob.dist) * 0.82;
      g.save();
      g.globalAlpha = Math.max(0, 1 - k * k);
      g.translate(px, py);
      g.rotate(ob.angle + ob.life * 5);
      g.scale(Math.max(0.35, 1 - k * 0.55), Math.max(0.35, 1 - k * 0.55));
      this.drawShape(g, ob.type, ob.r * 0.88, ob.variant);
      g.restore();
    }

    // Tornado creature
    this.drawTornado(g);

    // Particles
    for (const p of this.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      g.save();
      g.globalAlpha = Math.min(1, a * 1.6);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.color;
      if (p.kind === 'confetti') {
        g.fillRect(-p.size * 0.6, -p.size * 0.32, p.size * 1.2, p.size * 0.64);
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

    // Floating score texts
    for (const f of this.floaters) {
      const k = clamp(f.t / f.dur, 0, 1);
      const pop = easeOutBack(clamp(f.t / 0.18, 0, 1));
      const alpha = k > 0.68 ? 1 - (k - 0.68) / 0.32 : 1;
      g.save();
      g.globalAlpha = alpha;
      g.translate(f.x, f.y - easeOutCubic(k) * 44);
      g.scale(pop, pop);
      g.textAlign = 'center';
      g.font = `800 ${f.size}px ${FONT_DISPLAY}`;
      g.lineJoin = 'round';
      g.strokeStyle = '#14384A';
      g.lineWidth = 9;
      g.strokeText(f.text, 0, 0);
      g.fillStyle = f.color;
      g.fillText(f.text, 0, 0);
      g.restore();
    }

    this.drawHud(g, fa);

    // finale banner
    if (this.finale) {
      const k = clamp(this.finaleT / 0.3, 0, 1);
      g.save();
      g.translate(W / 2, H * 0.5 - 20);
      g.scale(easeOutBack(k), easeOutBack(k));
      g.textAlign = 'center';
      g.font = `800 64px ${FONT_DISPLAY}`;
      g.lineJoin = 'round';
      g.strokeStyle = '#14384A';
      g.lineWidth = 14;
      g.strokeText(fa ? 'شهر را بلعیدی!' : 'TOWN SWALLOWED!', 0, 0);
      g.fillStyle = '#FFE36E';
      g.fillText(fa ? 'شهر را بلعیدی!' : 'TOWN SWALLOWED!', 0, 0);
      g.font = `700 28px ${FONT_MONO}`;
      g.lineWidth = 8;
      g.strokeText(fa ? `پاداش زمان +${fmtNumber(this.timeBonus, 'fa')}` : `TIME BONUS +${this.timeBonus}`, 0, 52);
      g.fillStyle = '#FFF7E6';
      g.fillText(fa ? `پاداش زمان +${fmtNumber(this.timeBonus, 'fa')}` : `TIME BONUS +${this.timeBonus}`, 0, 52);
      g.restore();
    }

    if (this.flash > 0.01) {
      g.fillStyle = `rgba(255, 246, 214, ${this.flash * 0.5})`;
      g.fillRect(0, 0, W, H);
    }
    g.restore();
  }

  private drawHud(g: CanvasRenderingContext2D, fa: boolean): void {
    // Top strip backing
    const grad = g.createLinearGradient(0, 140, 0, 300);
    grad.addColorStop(0, 'rgba(16, 48, 64, 0.84)');
    grad.addColorStop(1, 'rgba(16, 48, 64, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 130, W, 170);

    // Score left
    g.save();
    g.textAlign = 'left';
    g.font = `500 21px ${FONT_MONO}`;
    g.fillStyle = '#FFE9B0';
    g.fillText(fa ? 'امتیاز' : 'SCORE', 48, 188);
    g.font = `800 72px ${FONT_DISPLAY}`;
    g.fillStyle = '#FFFDF4';
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(13, 40, 55, 0.55)';
    g.lineWidth = 8;
    const scoreStr = fmtNumber(this.score, fa ? 'fa' : 'en');
    g.strokeText(scoreStr, 44, 256);
    g.fillText(scoreStr, 44, 256);
    g.restore();

    // Timer right
    g.save();
    g.textAlign = 'right';
    g.font = `500 21px ${FONT_MONO}`;
    g.fillStyle = '#FFE9B0';
    g.fillText(fa ? 'زمان' : 'TIME', 852, 188);
    g.font = `800 68px ${FONT_DISPLAY}`;
    const low = this.timeLeft <= 10 && !this.finale;
    g.fillStyle = low ? '#FFB199' : '#FFFDF4';
    g.strokeStyle = 'rgba(13, 40, 55, 0.55)';
    g.lineWidth = 8;
    const secs = Math.max(0, Math.ceil(this.timeLeft));
    const tstr = `${fa ? fmtNumber(Math.floor(secs / 60), 'fa') : Math.floor(secs / 60)}:${fa ? fmtNumber(secs % 60, 'fa').padStart(2, '۰') : String(secs % 60).padStart(2, '0')}`;
    g.strokeText(tstr, 854, 252);
    g.fillText(tstr, 854, 252);
    // timer bar
    rr(g, 622, 266, 230, 12, 6);
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.fill();
    const frac = clamp(this.timeLeft / TIME_LIMIT, 0, 1);
    rr(g, 622, 266, Math.max(12, 230 * frac), 12, 6);
    g.fillStyle = low ? '#FF8A6A' : '#FFD25E';
    g.fill();
    g.restore();

    // Center: chain pill + growth bar
    const chainOn = this.chain > 1;
    const pulse = 1 + Math.max(0, this.chainTimer - 1.1) * 0.8;
    g.save();
    g.translate(W / 2, 206);
    g.scale(pulse, pulse);
    rr(g, -92, -25, 184, 50, 25);
    g.fillStyle = chainOn ? '#FFD25E' : 'rgba(255,255,255,0.16)';
    g.fill();
    g.strokeStyle = chainOn ? '#17384B' : 'rgba(255,255,255,0.25)';
    g.lineWidth = 4;
    g.stroke();
    g.font = `800 25px ${FONT_DISPLAY}`;
    g.textAlign = 'center';
    g.fillStyle = chainOn ? '#17384B' : '#EAF6F7';
    g.fillText(fa ? `زنجیره ×${fmtNumber(Math.max(1, this.chain), 'fa')}` : `CHAIN ×${Math.max(1, this.chain)}`, 0, 9);
    g.restore();

    // growth meter
    g.save();
    rr(g, 318, 247, 264, 14, 7);
    g.fillStyle = 'rgba(13, 40, 55, 0.45)';
    g.fill();
    const gf = clamp(this.R / 150, 0, 1);
    rr(g, 318, 247, Math.max(14, 264 * gf), 14, 7);
    g.fillStyle = gf >= 1 ? '#FFE36E' : '#8AD2F0';
    g.fill();
    // finish flag tick
    g.fillStyle = '#FFF3C4';
    g.fillRect(318 + 264 - 4, 242, 4, 24);
    g.font = `600 15px ${FONT_MONO}`;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255,253,244,0.9)';
    g.fillText(fa ? `اندازه ${fmtNumber(Math.round(this.R), 'fa')} · هدف ۱۵۰` : `SIZE ${Math.round(this.R)} · GOAL 150`, 450, 284);
    g.restore();
  }

  private drawNeedBadge(g: CanvasRenderingContext2D, o: TObject): void {
    const fa = this.ctx.lang() === 'fa';
    const bx = o.x + o.r * 0.62;
    const by = o.y - o.r * 0.92;
    const label = fa ? `${fmtNumber(Math.ceil(o.need), 'fa')}` : `${Math.ceil(o.need)}`;
    g.save();
    g.translate(bx, by);
    rr(g, -22, -16, 66, 32, 16);
    g.fillStyle = 'rgba(23, 56, 75, 0.92)';
    g.fill();
    // padlock
    g.strokeStyle = '#FFE9B0';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(-8, -3, 5, Math.PI, 0);
    g.stroke();
    g.fillStyle = '#FFE9B0';
    rr(g, -14, -3, 12, 10, 2);
    g.fill();
    g.font = `700 19px ${FONT_MONO}`;
    g.textAlign = 'left';
    g.fillStyle = '#FFE9B0';
    g.fillText(label, 4, 7);
    g.restore();
  }

  private drawTornado(g: CanvasRenderingContext2D): void {
    const R = this.R;
    if (this.finale) return; // the storm twirls off-screen with the wheel
    g.save();
    // ground shadow
    g.fillStyle = 'rgba(15, 45, 62, 0.2)';
    g.beginPath();
    g.ellipse(this.x + 10, this.y + R * 0.42, R * 0.98, R * 0.56, 0, 0, TAU);
    g.fill();

    g.translate(this.x, this.y);
    const spin = this.time * (4.2 + Math.min(3, R / 50));
    // soft bluish disc
    const disc = g.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.12);
    disc.addColorStop(0, 'rgba(255,255,255,0.88)');
    disc.addColorStop(0.55, 'rgba(220,245,255,0.52)');
    disc.addColorStop(0.86, 'rgba(170,225,246,0.2)');
    disc.addColorStop(1, 'rgba(170,225,246,0)');
    g.fillStyle = disc;
    g.beginPath();
    g.arc(0, 0, R * 1.12, 0, TAU);
    g.fill();

    // spiral arms
    const turns = 2.35;
    const steps = 44;
    for (let arm = 0; arm < 3; arm++) {
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const k = i / steps;
        const ang = spin * (arm === 1 ? -0.65 : 1) + arm * ((Math.PI * 2) / 3) + k * turns * Math.PI;
        const rad = R * (0.14 + k * 0.92);
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad * 0.9;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.strokeStyle = arm === 1 ? 'rgba(160, 222, 244, 0.85)' : arm === 2 ? 'rgba(255,255,255,0.72)' : '#FFFFFF';
      g.lineWidth = Math.max(5, R * (arm === 0 ? 0.19 : 0.14));
      g.stroke();
    }
    // spinning speed lines
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 4;
    g.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const a = -spin * 1.3 + i * 1.35;
      const r1 = R * (1.02 + 0.06 * Math.sin(i * 2.3));
      const r2 = r1 + Math.max(10, R * 0.16);
      g.beginPath();
      g.arc(0, 0, (r1 + r2) / 2, a, a + 0.28);
      g.stroke();
    }

    // sparkly little face
    const face = Math.min(1, R / 44);
    const eyeY = -R * 0.08;
    const lookX = clamp(this.vx / 470, -1, 1) * R * 0.06;
    const lookY = clamp(this.vy / 470, -1, 1) * R * 0.05;
    for (const s of [-1, 1]) {
      g.fillStyle = '#17384B';
      g.beginPath();
      g.ellipse(lookX + s * R * 0.17, eyeY + lookY, R * 0.075 * face, R * 0.105 * face, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.arc(lookX + s * R * 0.17 - R * 0.022, eyeY + lookY - R * 0.035, R * 0.027 * face, 0, TAU);
      g.fill();
    }
    g.strokeStyle = '#17384B';
    g.lineWidth = Math.max(2.5, R * 0.045);
    g.beginPath();
    g.arc(lookX, eyeY + R * 0.1, R * 0.08 * face, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
    // blush
    g.fillStyle = 'rgba(255, 150, 160, 0.5)';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(lookX + s * R * 0.3, eyeY + R * 0.11, R * 0.055 * face, R * 0.032 * face, 0, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  private drawObject(g: CanvasRenderingContext2D, o: TObject): void {
    const t = this.time;
    const bob = o.type === 'ferris' ? 0 : Math.sin(t * 1.7 + o.phase) * (o.tier === 0 ? 2.2 : 1.1);
    const wob = o.bumpT > 0 ? Math.sin(o.bumpT * 38) * 0.09 * (o.bumpT / 0.5) : Math.sin(t * 1.1 + o.phase) * 0.025;
    const scale = 1 + (o.bumpT > 0 ? Math.sin(o.bumpT * 30) * 0.03 : 0);

    // shadow
    g.save();
    g.fillStyle = 'rgba(16, 48, 64, 0.18)';
    g.beginPath();
    g.ellipse(o.x + o.r * 0.1, o.y + o.r * 0.32, o.r * 0.92, o.r * 0.55, 0, 0, TAU);
    g.fill();
    g.restore();

    g.save();
    g.translate(o.x, o.y + bob);
    g.rotate(wob);
    g.scale(scale, scale);
    this.drawShape(g, o.type, o.r, o.variant);
    g.restore();
  }

  private drawShape(g: CanvasRenderingContext2D, type: ObjType, r: number, variant: number): void {
    const lw = Math.max(3, r * 0.085);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = INK;
    g.lineWidth = lw;
    switch (type) {
      case 'leaf':
        this.shapeLeaf(g, r, variant, lw);
        break;
      case 'flower':
        this.shapeFlower(g, r, variant, lw);
        break;
      case 'cup':
        this.shapeCup(g, r, lw);
        break;
      case 'duck':
        this.shapeDuck(g, r, lw);
        break;
      case 'balloon':
        this.shapeBalloon(g, r, variant, lw);
        break;
      case 'book':
        this.shapeBook(g, r, lw);
        break;
      case 'chicken':
        this.shapeChicken(g, r, lw);
        break;
      case 'sheep':
        this.shapeSheep(g, r, lw);
        break;
      case 'bike':
        this.shapeBike(g, r, variant, lw);
        break;
      case 'mailbox':
        this.shapeMailbox(g, r, lw);
        break;
      case 'tree':
        this.shapeTree(g, r, lw);
        break;
      case 'car':
        this.shapeCar(g, r, variant, lw);
        break;
      case 'stall':
        this.shapeStall(g, r, variant, lw);
        break;
      case 'house':
        this.shapeHouse(g, r, variant, lw);
        break;
      case 'ferris':
        this.shapeFerris(g, r, lw);
        break;
    }
  }

  private shapeLeaf(g: CanvasRenderingContext2D, r: number, variant: number, lw: number): void {
    g.save();
    g.rotate(variant * 0.5 - 0.5);
    g.beginPath();
    g.moveTo(-r * 0.86, 0);
    g.quadraticCurveTo(-r * 0.12, -r * 0.82, r * 0.92, 0);
    g.quadraticCurveTo(-r * 0.12, r * 0.82, -r * 0.86, 0);
    g.closePath();
    g.fillStyle = variant % 2 === 0 ? '#63B35D' : '#84C46A';
    g.fill();
    g.lineWidth = lw;
    g.stroke();
    g.strokeStyle = '#2E6B4B';
    g.lineWidth = Math.max(2, lw * 0.55);
    g.beginPath();
    g.moveTo(-r * 0.66, 0);
    g.lineTo(r * 0.72, 0);
    g.moveTo(-r * 0.15, 0);
    g.lineTo(r * 0.1, -r * 0.32);
    g.moveTo(r * 0.1, 0);
    g.lineTo(r * 0.32, r * 0.28);
    g.stroke();
    g.restore();
  }

  private shapeFlower(g: CanvasRenderingContext2D, r: number, variant: number, lw: number): void {
    const petal = variant % 2 === 0 ? '#FF9DB5' : '#FFF4E4';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      g.beginPath();
      g.arc(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.45, 0, TAU);
      g.fillStyle = petal;
      g.fill();
      g.lineWidth = lw * 0.8;
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 0, r * 0.33, 0, TAU);
    g.fillStyle = '#FFD25E';
    g.fill();
    g.lineWidth = lw;
    g.stroke();
    g.fillStyle = '#17384B';
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + variant;
      g.beginPath();
      g.arc(Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12, r * 0.055, 0, TAU);
      g.fill();
    }
  }

  private shapeCup(g: CanvasRenderingContext2D, r: number, lw: number): void {
    // straw
    g.strokeStyle = INK;
    g.lineWidth = lw * 2.6;
    g.beginPath();
    g.moveTo(r * 0.24, -r * 0.45);
    g.lineTo(r * 0.58, -r * 1.02);
    g.stroke();
    g.strokeStyle = '#E95736';
    g.lineWidth = lw * 1.15;
    g.beginPath();
    g.moveTo(r * 0.24, -r * 0.45);
    g.lineTo(r * 0.58, -r * 1.02);
    g.stroke();
    // cup
    rr(g, -r * 0.62, -r * 0.55, r * 1.24, r * 1.42, r * 0.24);
    g.fillStyle = '#FFF8EA';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // lid
    rr(g, -r * 0.7, -r * 0.68, r * 1.4, r * 0.28, r * 0.12);
    g.fillStyle = '#F2E2C8';
    g.fill();
    g.stroke();
    // sleeve
    g.save();
    rr(g, -r * 0.62, -r * 0.55, r * 1.24, r * 1.42, r * 0.24);
    g.clip();
    g.fillStyle = '#C97A4E';
    g.fillRect(-r * 0.62, -r * 0.08, r * 1.24, r * 0.54);
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(-r * 0.62, -r * 0.08);
    g.lineTo(r * 0.62, -r * 0.08);
    g.moveTo(-r * 0.62, r * 0.46);
    g.lineTo(r * 0.62, r * 0.46);
    g.stroke();
    // heart on sleeve
    g.fillStyle = '#FFF8EA';
    const hy = r * 0.2;
    g.beginPath();
    g.moveTo(0, hy + r * 0.15);
    g.bezierCurveTo(-r * 0.25, hy - r * 0.02, -r * 0.18, hy - r * 0.2, 0, hy - r * 0.07);
    g.bezierCurveTo(r * 0.18, hy - r * 0.2, r * 0.25, hy - r * 0.02, 0, hy + r * 0.15);
    g.fill();
    g.restore();
  }

  private shapeDuck(g: CanvasRenderingContext2D, r: number, lw: number): void {
    g.fillStyle = 'rgba(255,210,63,0.92)';
    // body
    g.beginPath();
    g.ellipse(-r * 0.1, r * 0.18, r * 0.82, r * 0.56, 0, 0, TAU);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // tail
    g.beginPath();
    g.moveTo(-r * 0.75, r * 0.06);
    g.lineTo(-r * 1.06, -r * 0.2);
    g.lineTo(-r * 0.72, -r * 0.1);
    g.closePath();
    g.fillStyle = '#FFD23F';
    g.fill();
    g.stroke();
    // head
    g.beginPath();
    g.arc(r * 0.46, -r * 0.42, r * 0.43, 0, TAU);
    g.fillStyle = '#FFD23F';
    g.fill();
    g.stroke();
    // beak
    g.beginPath();
    g.moveTo(r * 0.82, -r * 0.46);
    g.lineTo(r * 1.22, -r * 0.32);
    g.lineTo(r * 0.82, -r * 0.18);
    g.closePath();
    g.fillStyle = '#FF8A2B';
    g.fill();
    g.stroke();
    // wing
    g.beginPath();
    g.arc(-r * 0.16, r * 0.18, r * 0.42, 0.15, Math.PI * 0.95);
    g.strokeStyle = '#D99B1C';
    g.lineWidth = lw * 0.9;
    g.stroke();
    // eye
    g.fillStyle = INK;
    g.beginPath();
    g.arc(r * 0.54, -r * 0.5, r * 0.075, 0, TAU);
    g.fill();
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.arc(r * 0.56, -r * 0.52, r * 0.026, 0, TAU);
    g.fill();
  }

  private shapeBalloon(g: CanvasRenderingContext2D, r: number, variant: number, lw: number): void {
    const cols = ['#FF6262', '#F4C95D', '#7CC6F2', '#F39D8C'];
    const col = cols[variant % cols.length];
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.8;
    g.beginPath();
    g.moveTo(0, r * 0.64);
    g.bezierCurveTo(r * 0.35, r * 0.86, -r * 0.24, r * 0.94, r * 0.08, r * 1.18);
    g.stroke();
    g.beginPath();
    g.ellipse(0, -r * 0.16, r * 0.68, r * 0.82, 0, 0, TAU);
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // knot
    g.beginPath();
    g.moveTo(-r * 0.14, r * 0.62);
    g.lineTo(0, r * 0.8);
    g.lineTo(r * 0.14, r * 0.62);
    g.closePath();
    g.fillStyle = col;
    g.fill();
    g.stroke();
    // highlight
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = lw * 0.85;
    g.beginPath();
    g.arc(-r * 0.1, -r * 0.1, r * 0.42, Math.PI * 1.05, Math.PI * 1.5);
    g.stroke();
  }

  private shapeBook(g: CanvasRenderingContext2D, r: number, lw: number): void {
    // bottom book
    rr(g, -r * 0.86, -r * 0.08, r * 1.72, r * 0.92, r * 0.15);
    g.fillStyle = '#4F7CD9';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    g.fillStyle = '#FFF8EA';
    g.fillRect(-r * 0.72, r * 0.42, r * 1.44, r * 0.15);
    // top book
    g.save();
    g.translate(-r * 0.02, -r * 0.1);
    g.rotate(-0.13);
    rr(g, -r * 0.78, -r * 0.74, r * 1.5, r * 0.74, r * 0.13);
    g.fillStyle = '#F2B544';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    g.fillStyle = '#FFF8EA';
    g.fillRect(-r * 0.65, -r * 0.14, r * 1.24, r * 0.12);
    g.fillStyle = '#E95736';
    g.fillRect(r * 0.3, -r * 0.74, r * 0.16, r * 0.5);
    g.restore();
  }

  private shapeChicken(g: CanvasRenderingContext2D, r: number, lw: number): void {
    // legs
    g.strokeStyle = INK;
    g.lineWidth = lw * 2.4;
    g.beginPath();
    g.moveTo(-r * 0.16, r * 0.52);
    g.lineTo(-r * 0.16, r * 0.86);
    g.moveTo(r * 0.2, r * 0.52);
    g.lineTo(r * 0.2, r * 0.86);
    g.stroke();
    g.strokeStyle = '#F2A33A';
    g.lineWidth = lw * 1.1;
    g.beginPath();
    g.moveTo(-r * 0.16, r * 0.52);
    g.lineTo(-r * 0.16, r * 0.86);
    g.moveTo(r * 0.2, r * 0.52);
    g.lineTo(r * 0.2, r * 0.86);
    g.stroke();
    // body
    g.beginPath();
    g.ellipse(r * 0.14, r * 0.12, r * 0.74, r * 0.62, 0, 0, TAU);
    g.fillStyle = '#FFF9EC';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // tail
    g.beginPath();
    g.moveTo(r * 0.66, r * 0.02);
    g.quadraticCurveTo(r * 1.05, -r * 0.3, r * 0.86, r * 0.34);
    g.fillStyle = '#FFF9EC';
    g.fill();
    g.stroke();
    // head
    g.beginPath();
    g.arc(-r * 0.5, -r * 0.36, r * 0.42, 0, TAU);
    g.fillStyle = '#FFF9EC';
    g.fill();
    g.stroke();
    // comb
    g.fillStyle = '#E95736';
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(-r * 0.72 + i * r * 0.19, -r * 0.8 - (i === 1 ? r * 0.08 : 0), r * 0.14, 0, TAU);
      g.fill();
      g.stroke();
    }
    // beak + wattle
    g.beginPath();
    g.moveTo(-r * 0.86, -r * 0.32);
    g.lineTo(-r * 1.18, -r * 0.22);
    g.lineTo(-r * 0.86, -r * 0.12);
    g.closePath();
    g.fillStyle = '#F2A33A';
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(-r * 0.78, -r * 0.08, r * 0.1, 0, TAU);
    g.fillStyle = '#E95736';
    g.fill();
    // eye + wing
    g.fillStyle = INK;
    g.beginPath();
    g.arc(-r * 0.6, -r * 0.4, r * 0.07, 0, TAU);
    g.fill();
    g.strokeStyle = '#D9C6A8';
    g.lineWidth = lw * 0.8;
    g.beginPath();
    g.arc(r * 0.16, r * 0.14, r * 0.34, 0.35, Math.PI * 0.95);
    g.stroke();
  }

  private shapeSheep(g: CanvasRenderingContext2D, r: number, lw: number): void {
    // legs
    g.fillStyle = '#3D3A36';
    for (const lx of [-0.45, -0.15, 0.2, 0.48]) {
      rr(g, lx * r - r * 0.07, r * 0.4, r * 0.14, r * 0.42, r * 0.05);
      g.fill();
    }
    // fluffy body
    const puffs: Array<[number, number, number]> = [
      [-0.34, -0.1, 0.5],
      [0.22, -0.2, 0.5],
      [-0.02, -0.42, 0.46],
      [0.44, 0.08, 0.42],
      [-0.42, 0.24, 0.44],
      [0.0, 0.1, 0.58],
      [0.16, 0.38, 0.42],
      [-0.16, 0.34, 0.4],
    ];
    g.strokeStyle = INK;
    g.lineWidth = lw;
    for (const [px, py, pr] of puffs) {
      g.beginPath();
      g.arc(px * r, py * r, pr * r, 0, TAU);
      g.fillStyle = '#FFF9EC';
      g.fill();
    }
    for (const [px, py, pr] of puffs) {
      g.beginPath();
      g.arc(px * r, py * r, pr * r, 0, TAU);
      g.stroke();
    }
    // face
    g.beginPath();
    g.ellipse(r * 0.38, r * 0.22, r * 0.34, r * 0.3, 0.15, 0, TAU);
    g.fillStyle = '#3B3A36';
    g.fill();
    g.strokeStyle = INK;
    g.stroke();
    // ears
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(r * (0.38 + s * 0.36), r * 0.12, r * 0.14, r * 0.08, s * 0.4, 0, TAU);
      g.fillStyle = '#3B3A36';
      g.fill();
    }
    // eyes
    g.fillStyle = '#FFF9EC';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(r * (0.38 + s * 0.14), r * 0.18, r * 0.055, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#FFB3C1';
    g.beginPath();
    g.arc(r * 0.38, r * 0.34, r * 0.065, 0, TAU);
    g.fill();
  }

  private shapeBike(g: CanvasRenderingContext2D, r: number, variant: number, lw: number): void {
    const frame = ['#E95736', '#F2A33A', '#2F7D62'][variant % 3];
    g.strokeStyle = INK;
    g.lineWidth = lw * 2.2;
    for (const wx of [-0.62, 0.62]) {
      g.beginPath();
      g.arc(wx * r, r * 0.28, r * 0.38, 0, TAU);
      g.stroke();
    }
    g.strokeStyle = '#DCE6EA';
    g.lineWidth = lw * 0.85;
    for (const wx of [-0.62, 0.62]) {
      g.beginPath();
      g.arc(wx * r, r * 0.28, r * 0.38, 0, TAU);
      g.stroke();
      g.strokeStyle = 'rgba(23,56,75,0.55)';
      g.lineWidth = lw * 0.4;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI;
        g.beginPath();
        g.moveTo(wx * r + Math.cos(a) * r * 0.32, r * 0.28 + Math.sin(a) * r * 0.32);
        g.lineTo(wx * r - Math.cos(a) * r * 0.32, r * 0.28 - Math.sin(a) * r * 0.32);
        g.stroke();
      }
      g.strokeStyle = '#DCE6EA';
      g.lineWidth = lw * 0.85;
    }
    // frame
    g.strokeStyle = INK;
    g.lineWidth = lw * 2.5;
    const framePath = () => {
      g.beginPath();
      g.moveTo(-r * 0.62, r * 0.28);
      g.lineTo(-r * 0.18, -r * 0.3);
      g.lineTo(r * 0.42, -r * 0.26);
      g.lineTo(r * 0.62, r * 0.28);
      g.moveTo(-r * 0.18, -r * 0.3);
      g.lineTo(-r * 0.02, r * 0.28);
      g.lineTo(r * 0.42, -r * 0.26);
      g.moveTo(-r * 0.02, r * 0.28);
      g.lineTo(-r * 0.62, r * 0.28);
      g.moveTo(r * 0.42, -r * 0.26);
      g.lineTo(r * 0.38, -r * 0.52);
      g.lineTo(r * 0.62, -r * 0.58);
    };
    framePath();
    g.stroke();
    g.strokeStyle = frame;
    g.lineWidth = lw * 1.15;
    framePath();
    g.stroke();
    // saddle
    g.fillStyle = INK;
    rr(g, -r * 0.36, -r * 0.48, r * 0.36, r * 0.14, r * 0.06);
    g.fill();
  }

  private shapeMailbox(g: CanvasRenderingContext2D, r: number, lw: number): void {
    // post
    rr(g, -r * 0.13, r * 0.05, r * 0.26, r * 0.95, r * 0.06);
    g.fillStyle = '#9B7A54';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // box
    rr(g, -r * 0.72, -r * 0.66, r * 1.44, r * 0.92, r * 0.3);
    g.fillStyle = '#3F7FD0';
    g.fill();
    g.stroke();
    // highlight
    rr(g, -r * 0.52, -r * 0.5, r * 0.9, r * 0.14, r * 0.07);
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fill();
    // slot
    rr(g, -r * 0.42, -r * 0.14, r * 0.84, r * 0.1, r * 0.05);
    g.fillStyle = '#17384B';
    g.fill();
    // flag
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.9;
    g.beginPath();
    g.moveTo(r * 0.6, -r * 0.5);
    g.lineTo(r * 0.6, -r * 1.0);
    g.stroke();
    g.beginPath();
    g.moveTo(r * 0.6, -r * 1.0);
    g.lineTo(r * 0.2, -r * 0.86);
    g.lineTo(r * 0.6, -r * 0.72);
    g.closePath();
    g.fillStyle = '#E95736';
    g.fill();
    g.stroke();
  }

  private shapeTree(g: CanvasRenderingContext2D, r: number, lw: number): void {
    // trunk
    rr(g, -r * 0.18, r * 0.1, r * 0.36, r * 0.92, r * 0.08);
    g.fillStyle = '#8E5E3B';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // canopy
    const puffs: Array<[number, number, number]> = [
      [-0.44, -0.08, 0.52],
      [0.44, -0.08, 0.52],
      [0, -0.44, 0.62],
      [0.02, 0.06, 0.6],
      [-0.26, -0.4, 0.42],
      [0.3, -0.24, 0.4],
    ];
    for (const [px, py, pr] of puffs) {
      g.beginPath();
      g.arc(px * r, py * r, pr * r, 0, TAU);
      g.fillStyle = '#55AD64';
      g.fill();
    }
    g.strokeStyle = INK;
    g.lineWidth = lw;
    for (const [px, py, pr] of puffs) {
      g.beginPath();
      g.arc(px * r, py * r, pr * r, 0, TAU);
      g.stroke();
    }
    // apples
    for (const [ax, ay] of [
      [-0.34, -0.2],
      [0.26, -0.38],
      [0.36, 0.06],
      [-0.1, 0.18],
    ] as const) {
      g.beginPath();
      g.arc(ax * r, ay * r, r * 0.1, 0, TAU);
      g.fillStyle = '#E95736';
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = lw * 0.55;
      g.stroke();
    }
    // highlights
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.beginPath();
    g.arc(-r * 0.24, -r * 0.52, r * 0.16, 0, TAU);
    g.fill();
  }

  private shapeCar(g: CanvasRenderingContext2D, r: number, variant: number, lw: number): void {
    const cols = ['#E95736', '#F2B33A', '#45A5D8', '#8E6FD8'];
    const col = cols[variant % cols.length];
    // wheels behind body
    g.fillStyle = '#263238';
    g.strokeStyle = INK;
    g.lineWidth = lw;
    for (const wx of [-0.56, 0.56]) {
      g.beginPath();
      g.arc(wx * r, r * 0.48, r * 0.27, 0, TAU);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(wx * r, r * 0.48, r * 0.1, 0, TAU);
      g.fillStyle = '#CFD8DC';
      g.fill();
      g.fillStyle = '#263238';
    }
    // cabin
    rr(g, -r * 0.46, -r * 0.72, r * 1.0, r * 0.66, r * 0.24);
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // windows
    g.fillStyle = '#CDEBF7';
    rr(g, -r * 0.32, -r * 0.58, r * 0.34, r * 0.34, r * 0.08);
    g.fill();
    g.stroke();
    rr(g, r * 0.08, -r * 0.58, r * 0.3, r * 0.34, r * 0.08);
    g.fill();
    g.stroke();
    // body
    rr(g, -r * 0.98, -r * 0.16, r * 1.96, r * 0.74, r * 0.3);
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // highlight  door line
    g.strokeStyle = 'rgba(23,56,75,0.45)';
    g.lineWidth = lw * 0.65;
    g.beginPath();
    g.moveTo(-r * 0.02, -r * 0.12);
    g.lineTo(-r * 0.02, r * 0.5);
    g.stroke();
    // lights
    g.fillStyle = '#FFE36E';
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.7;
    g.beginPath();
    g.arc(r * 0.82, r * 0.12, r * 0.12, 0, TAU);
    g.fill();
    g.stroke();
    g.fillStyle = '#E95736';
    g.beginPath();
    g.arc(-r * 0.84, r * 0.12, r * 0.09, 0, TAU);
    g.fill();
    // roof luggage for charm
    rr(g, -r * 0.24, -r * 0.94, r * 0.58, r * 0.2, r * 0.08);
    g.fillStyle = '#F6E7CA';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.8;
    g.stroke();
  }

  private shapeStall(g: CanvasRenderingContext2D, r: number, variant: number, lw: number): void {
    const cols = [
      ['#E95736', '#FFF4DC'],
      ['#2F7D62', '#FFF4DC'],
      ['#3F7FD0', '#FFE9B0'],
    ];
    const [c1, c2] = cols[variant % cols.length];
    // poles
    g.strokeStyle = INK;
    g.lineWidth = lw * 1.6;
    g.beginPath();
    g.moveTo(-r * 0.72, r * 0.1);
    g.lineTo(-r * 0.72, r * 0.72);
    g.moveTo(r * 0.72, r * 0.1);
    g.lineTo(r * 0.72, r * 0.72);
    g.stroke();
    // counter
    rr(g, -r * 0.86, r * 0.22, r * 1.72, r * 0.6, r * 0.1);
    g.fillStyle = '#B97F4E';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    g.fillStyle = '#8E5E3B';
    rr(g, -r * 0.78, r * 0.55, r * 1.56, r * 0.14, r * 0.06);
    g.fill();
    // fruit
    const fruit = ['#FFD25E', '#E95736', '#8FC96B', '#FF9A4A'];
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(r * (-0.56 + i * 0.22), r * 0.16, r * 0.105, 0, TAU);
      g.fillStyle = fruit[i % fruit.length];
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = lw * 0.6;
      g.stroke();
    }
    // awning with scalloped bottom
    g.beginPath();
    g.moveTo(-r * 0.94, -r * 0.42);
    g.lineTo(r * 0.94, -r * 0.42);
    g.lineTo(r * 0.8, r * 0.04);
    for (let i = 5; i >= 0; i--) {
      const sx = -r * 0.8 + (i + 0.5) * ((r * 1.6) / 6);
      g.arc(sx, r * 0.04, (r * 1.6) / 12, 0, Math.PI);
    }
    g.closePath();
    g.fillStyle = c2;
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < 6; i += 2) {
      g.fillStyle = c1;
      g.fillRect(-r * 0.94 + i * ((r * 1.88) / 6), -r * 0.46, (r * 1.88) / 6, r * 0.68);
    }
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // top sign
    rr(g, -r * 0.42, -r * 0.8, r * 0.84, r * 0.32, r * 0.12);
    g.fillStyle = '#FFF4DC';
    g.fill();
    g.stroke();
    g.fillStyle = INK;
    g.font = `800 ${r * 0.24}px ${FONT_DISPLAY}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('FRESH', 0, -r * 0.63);
    g.textBaseline = 'alphabetic';
  }

  private shapeHouse(g: CanvasRenderingContext2D, r: number, variant: number, lw: number): void {
    const roofs = ['#E95736', '#3F7FD0', '#8E5E3B', '#2F7D62'];
    const roof = roofs[variant % roofs.length];
    // walls
    rr(g, -r * 0.78, -r * 0.08, r * 1.56, r * 1.06, r * 0.08);
    g.fillStyle = '#FFF2DB';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // roof
    g.beginPath();
    g.moveTo(-r * 1.0, -r * 0.04);
    g.lineTo(0, -r * 0.94);
    g.lineTo(r * 1.0, -r * 0.04);
    g.closePath();
    g.fillStyle = roof;
    g.fill();
    g.stroke();
    // roof highlight
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = lw * 0.8;
    g.beginPath();
    g.moveTo(-r * 0.6, -r * 0.28);
    g.lineTo(-r * 0.08, -r * 0.76);
    g.stroke();
    // chimney
    rr(g, r * 0.42, -r * 0.86, r * 0.26, r * 0.42, r * 0.04);
    g.fillStyle = '#B97F4E';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.9;
    g.stroke();
    // smoke puffs
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.55;
    for (const [sx, sy, sr] of [
      [0.62, -1.02, 0.15],
      [0.76, -1.22, 0.12],
      [0.58, -1.38, 0.1],
    ] as const) {
      g.beginPath();
      g.arc(sx * r, sy * r, sr * r, 0, TAU);
      g.fill();
      g.stroke();
    }
    // door
    rr(g, -r * 0.2, r * 0.32, r * 0.4, r * 0.66, r * 0.14);
    g.fillStyle = '#3F7FD0';
    g.fill();
    g.stroke();
    g.fillStyle = '#FFE36E';
    g.beginPath();
    g.arc(r * 0.1, r * 0.68, r * 0.045, 0, TAU);
    g.fill();
    // windows
    for (const wx of [-0.56, 0.56]) {
      rr(g, wx * r - r * 0.18, r * 0.2, r * 0.36, r * 0.36, r * 0.06);
      g.fillStyle = '#FFE36E';
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = lw * 0.85;
      g.stroke();
      g.beginPath();
      g.moveTo(wx * r, r * 0.2);
      g.lineTo(wx * r, r * 0.56);
      g.moveTo(wx * r - r * 0.18, r * 0.38);
      g.lineTo(wx * r + r * 0.18, r * 0.38);
      g.stroke();
    }
    // flower box
    rr(g, -r * 0.7, r * 0.56, r * 0.28, r * 0.14, r * 0.05);
    g.fillStyle = '#E95736';
    g.fill();
  }

  private shapeFerris(g: CanvasRenderingContext2D, r: number, lw: number): void {
    const cx = 0;
    const cy = -r * 0.1;
    const R = r * 0.86;
    // support legs
    g.strokeStyle = INK;
    g.lineWidth = lw * 2.4;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(-r * 0.52, r * 1.02);
    g.moveTo(cx, cy);
    g.lineTo(r * 0.52, r * 1.02);
    g.stroke();
    g.strokeStyle = '#F2A33A';
    g.lineWidth = lw * 1.1;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(-r * 0.52, r * 1.02);
    g.moveTo(cx, cy);
    g.lineTo(r * 0.52, r * 1.02);
    g.stroke();
    // base
    rr(g, -r * 0.7, r * 0.96, r * 1.4, r * 0.2, r * 0.08);
    g.fillStyle = '#E95736';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    // wheel ring
    g.beginPath();
    g.arc(cx, cy, R, 0, TAU);
    g.strokeStyle = INK;
    g.lineWidth = lw * 2.6;
    g.stroke();
    g.strokeStyle = '#F4C95D';
    g.lineWidth = lw * 1.25;
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, R * 0.84, 0, TAU);
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = lw * 0.55;
    g.stroke();
    // spokes
    g.strokeStyle = '#FFF4DC';
    g.lineWidth = lw * 0.62;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + this.time * 0.14;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      g.stroke();
    }
    // gondolas
    const gCols = ['#E95736', '#45A5D8', '#2F7D62', '#FFD25E', '#F39D8C', '#8E6FD8'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + this.time * 0.14 + Math.PI / 8;
      const gx = cx + Math.cos(a) * R;
      const gy = cy + Math.sin(a) * R;
      rr(g, gx - r * 0.13, gy - r * 0.04, r * 0.26, r * 0.22, r * 0.07);
      g.fillStyle = gCols[i % gCols.length];
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = lw * 0.72;
      g.stroke();
      g.beginPath();
      g.moveTo(gx, gy - r * 0.16);
      g.lineTo(gx, gy - r * 0.04);
      g.stroke();
    }
    // hub
    g.beginPath();
    g.arc(cx, cy, r * 0.23, 0, TAU);
    g.fillStyle = '#E95736';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = lw;
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, r * 0.09, 0, TAU);
    g.fillStyle = '#FFE36E';
    g.fill();
    g.stroke();
    // top flag
    g.strokeStyle = INK;
    g.lineWidth = lw * 0.8;
    g.beginPath();
    g.moveTo(cx, cy - R);
    g.lineTo(cx, cy - R - r * 0.26);
    g.stroke();
    g.beginPath();
    g.moveTo(cx, cy - R - r * 0.26);
    g.lineTo(cx + r * 0.28, cy - R - r * 0.18);
    g.lineTo(cx, cy - R - r * 0.08);
    g.closePath();
    g.fillStyle = '#E95736';
    g.fill();
    g.stroke();
  }
}
