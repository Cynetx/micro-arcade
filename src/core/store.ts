import type { GameId } from './games';
import { GAME_IDS } from './games';
import type { Lang } from './i18n';

export const SAVE_KEY = 'micro-arcade-save-v1';
export const SAVE_VERSION = 1;

export interface GameBest {
  score: number;
  plays: number;
}

export interface LocalScore {
  name: string;
  score: number;
  day: string;
  at: number;
}

export interface SaveData {
  version: number;
  settings: {
    lang: Lang;
    muted: boolean;
  };
  player: {
    name: string;
  };
  best: Partial<Record<GameId, GameBest>>;
  localScores: Partial<Record<GameId, LocalScore[]>>;
}

function detectLang(): Lang {
  try {
    const list = navigator.languages?.length ? navigator.languages : [navigator.language];
    if (list.some((l) => l && l.toLowerCase().startsWith('fa'))) return 'fa';
  } catch {
    /* ignore */
  }
  return 'en';
}

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    settings: { lang: detectLang(), muted: false },
    player: { name: '' },
    best: {},
    localScores: {},
  };
}

function clampScore(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return Math.max(0, Math.min(999_999, Math.round(n)));
}

export function loadSave(): SaveData {
  const fresh = defaultSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return fresh;
    const data = JSON.parse(raw) as Partial<SaveData> | null;
    if (!data || typeof data !== 'object') return fresh;
    fresh.settings.lang = data.settings?.lang === 'fa' ? 'fa' : data.settings?.lang === 'en' ? 'en' : fresh.settings.lang;
    fresh.settings.muted = Boolean(data.settings?.muted);
    fresh.player.name = typeof data.player?.name === 'string' ? data.player.name.slice(0, 14) : '';
    for (const id of GAME_IDS) {
      const b = data.best?.[id];
      if (b && typeof b === 'object') {
        fresh.best[id] = { score: clampScore(b.score), plays: Math.max(0, Math.min(1_000_000, Math.round(Number(b.plays) || 0))) };
      }
      const list = data.localScores?.[id];
      if (Array.isArray(list)) {
        fresh.localScores[id] = list
          .filter((e) => e && typeof e === 'object')
          .map((e) => ({
            name: String(e.name || 'Player').slice(0, 14),
            score: clampScore(e.score),
            day: String(e.day || '').slice(0, 10),
            at: Number(e.at) || 0,
          }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 8);
      }
    }
    return fresh;
  } catch {
    return fresh;
  }
}

export class ArcadeStore {
  data: SaveData;

  constructor() {
    this.data = loadSave();
  }

  flush(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      /* storage unavailable — play continues */
    }
  }

  setLang(lang: Lang): void {
    this.data.settings.lang = lang;
    this.flush();
  }

  setMuted(muted: boolean): void {
    this.data.settings.muted = muted;
    this.flush();
  }

  setPlayerName(name: string): void {
    const cleaned = name.trim().slice(0, 14);
    if (!cleaned) return;
    this.data.player.name = cleaned;
    this.flush();
  }

  bestFor(id: GameId): GameBest | undefined {
    return this.data.best[id];
  }

  localScores(id: GameId): LocalScore[] {
    return this.data.localScores[id] ?? [];
  }

  /** Record a finished run locally. Returns true when it beats the previous personal best. */
  recordResult(id: GameId, score: number, name: string, day: string): { isBest: boolean; prevBest: number; plays: number } {
    const cleanScore = clampScore(score);
    const prev = this.data.best[id] ?? { score: 0, plays: 0 };
    const prevBest = prev.plays === 0 ? 0 : prev.score;
    const isBest = prev.plays === 0 || cleanScore > prev.score;
    this.data.best[id] = { score: Math.max(prev.score, cleanScore), plays: prev.plays + 1 };
    const list = [...(this.data.localScores[id] ?? [])];
    list.push({ name: (name || 'Player').slice(0, 14), score: cleanScore, day, at: Date.now() });
    list.sort((a, b) => b.score - a.score);
    this.data.localScores[id] = list.slice(0, 8);
    // Only an explicit submit / rename persists player.name; the plain local run keeps the localized default.
    this.flush();
    return { isBest, prevBest, plays: prev.plays + 1 };
  }
}
