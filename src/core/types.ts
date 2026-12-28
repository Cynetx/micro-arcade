import type { ArcadeAudio } from './audio';
import type { GameId, Localized } from './games';
import type { Lang } from './i18n';

export type HapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';

export interface GameResultStat {
  label: Localized;
  value: string;
}

export interface GameResult {
  score: number;
  stats?: GameResultStat[];
  meta?: Record<string, unknown>;
}

export interface GameContext {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  /** Virtual canvas width is always 900; height depends on the stage aspect ratio. */
  w: number;
  h: number;
  seed: number;
  daily: boolean;
  audio: ArcadeAudio;
  lang: () => Lang;
  t: (en: string, fa: string) => string;
  haptic: (kind: HapticKind) => void;
  finish: (result: GameResult) => void;
  setCursor: (cursor: string) => void;
  reducedMotion: boolean;
  /** Signals that the host should run its own "start" handling — currently unused. */
  gameId: GameId;
}

export interface MiniGame {
  frame(dt: number, time: number): void;
  pointerDown(x: number, y: number, id: number): void;
  pointerMove(x: number, y: number, id: number): void;
  pointerUp(x: number, y: number, id: number): void;
  keyDown(code: string): void;
  keyUp?(code: string): void;
  resize?(): void;
  debugFinish?(score?: number): void;
}

export type GameFactory = (ctx: GameContext) => MiniGame;
