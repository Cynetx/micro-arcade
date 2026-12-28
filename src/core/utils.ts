export const TAU = Math.PI * 2;
export const FONT_DISPLAY = '"Bricolage Grotesque Variable", "Bricolage Grotesque", "Vazirmatn", "Arial Black", sans-serif';
export const FONT_BODY = '"Space Grotesk Variable", "Space Grotesk", "Vazirmatn", sans-serif';
export const FONT_MONO = '"DM Mono", "Vazirmatn", ui-monospace, monospace';

export type Ctx = CanvasRenderingContext2D;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number): number => clamp((v - a) / (b - a || 1), 0, 1);
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeOutBack = (t: number): number => {
  const c = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
};
export const easeInOut = (t: number): number => {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const k = clamp(t, 0, 1);
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const bl = Math.round(b1 + (b2 - b1) * k);
  return `rgb(${r},${g},${bl})`;
}

export function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
}

export interface TextOpts {
  size?: number;
  weight?: number | string;
  family?: string;
  color?: string;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
  alpha?: number;
  stroke?: string;
  strokeWidth?: number;
  maxWidth?: number;
  lineJoin?: CanvasLineJoin;
}

export function text(ctx: Ctx, str: string, x: number, y: number, opts: TextOpts = {}): void {
  const size = opts.size ?? 32;
  ctx.save();
  ctx.font = `${opts.weight ?? 800} ${size}px ${opts.family ?? FONT_DISPLAY}`;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  if (opts.stroke) {
    ctx.lineJoin = opts.lineJoin ?? 'round';
    ctx.strokeStyle = opts.stroke;
    ctx.lineWidth = opts.strokeWidth ?? 6;
    ctx.strokeText(str, x, y, opts.maxWidth);
  }
  ctx.fillStyle = opts.color ?? '#1B1512';
  ctx.fillText(str, x, y, opts.maxWidth);
  ctx.restore();
}

/** Draw text with an automatic outline + drop-shadow for busy backgrounds. */
export function badgeText(ctx: Ctx, str: string, x: number, y: number, opts: TextOpts & { shadow?: string } = {}): void {
  ctx.save();
  if (opts.shadow) {
    ctx.fillStyle = opts.shadow;
    ctx.font = `${opts.weight ?? 800} ${opts.size ?? 32}px ${opts.family ?? FONT_DISPLAY}`;
    ctx.textAlign = opts.align ?? 'left';
    ctx.textBaseline = opts.baseline ?? 'alphabetic';
    ctx.fillText(str, x + 4, y + 5, opts.maxWidth);
  }
  ctx.restore();
  text(ctx, str, x, y, { stroke: '#1B1512', strokeWidth: 6, ...opts });
}

export function starPath(ctx: Ctx, cx: number, cy: number, outer: number, inner: number, points = 5, rotation = -Math.PI / 2): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rotation + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function heartPath(ctx: Ctx, cx: number, cy: number, size: number): void {
  const s = size;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.42);
  ctx.bezierCurveTo(cx - s * 0.72, cy - s * 0.05, cx - s * 0.52, cy - s * 0.62, cx, cy - s * 0.22);
  ctx.bezierCurveTo(cx + s * 0.52, cy - s * 0.62, cx + s * 0.72, cy - s * 0.05, cx, cy + s * 0.42);
  ctx.closePath();
}

export function formatScore(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}
