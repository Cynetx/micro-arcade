import type { GameId } from './games';
import { todayUtc } from './i18n';
import { telegramInitData } from './telegram';

export type LeaderScope = 'daily' | 'all';

export interface RunInfo {
  game: GameId;
  day: string;
  seed: number;
  online: boolean;
  token: string | null;
  expiresAt?: number;
}

export interface LeaderEntry {
  rank: number;
  player: string;
  score: number;
  day?: string;
  you?: boolean;
}

export interface LeaderboardResult {
  entries: LeaderEntry[];
  source: 'd1' | 'preview' | 'offline';
  d1: boolean;
  day: string;
}

export interface SubmitResult {
  ok: boolean;
  persisted?: boolean;
  verified?: boolean;
  rank?: number | null;
  error?: string;
  offline?: boolean;
}

export interface ApiHealth {
  online: boolean;
  latencyMs: number | null;
  d1: boolean;
  day: string;
  version?: string;
}

/** Deterministic seed, identical to the Worker's offline fallback. */
export function localSeed(game: GameId, day: string): number {
  const text = `micro-arcade:${game}:${day}`;
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

async function fetchWithTimeout(input: string, init: RequestInit = {}, timeoutMs = 3500): Promise<Response> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: ctrl.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function readJson<T>(res: Response): Promise<T | null> {
  try {
    const type = res.headers.get('content-type') || '';
    if (!type.includes('application/json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

let lastHealth: ApiHealth = { online: false, latencyMs: null, d1: false, day: todayUtc() };

export function getApiHealth(): ApiHealth {
  return lastHealth;
}

export async function pingHealth(): Promise<ApiHealth> {
  const day = todayUtc();
  const started = performance.now();
  try {
    const res = await fetchWithTimeout('/api/health', { headers: { Accept: 'application/json' } }, 2600);
    const data = await readJson<{ ok?: boolean; d1?: boolean; day?: string; version?: string }>(res);
    if (res.ok && data?.ok) {
      lastHealth = {
        online: true,
        latencyMs: Math.max(1, Math.round(performance.now() - started)),
        d1: Boolean(data.d1),
        day: data.day || day,
        version: data.version,
      };
      return lastHealth;
    }
  } catch {
    /* static preview or offline */
  }
  lastHealth = { online: false, latencyMs: null, d1: false, day };
  return lastHealth;
}

export function localRunInfo(game: GameId): RunInfo {
  const day = todayUtc();
  return { game, day, seed: localSeed(game, day), online: false, token: null };
}

export async function startRun(game: GameId): Promise<RunInfo> {
  try {
    const res = await fetchWithTimeout(
      '/api/run/start',
      { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ game }) },
      5000,
    );
    const data = await readJson<{ ok?: boolean; token?: string; seed?: number; day?: string; expiresAt?: number }>(res);
    if (res.ok && data?.ok && typeof data.token === 'string' && typeof data.seed === 'number') {
      lastHealth = { ...lastHealth, online: true, day: data.day || lastHealth.day };
      return { game, day: data.day || todayUtc(), seed: data.seed >>> 0, online: true, token: data.token, expiresAt: data.expiresAt };
    }
  } catch {
    /* use local fallback */
  }
  return localRunInfo(game);
}

export async function submitScore(params: { game: GameId; score: number; token: string; name: string; meta?: Record<string, unknown> }): Promise<SubmitResult> {
  try {
    const res = await fetchWithTimeout(
      '/api/score',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(params),
      },
      6000,
    );
    const data = await readJson<SubmitResult & { ok?: boolean }>(res);
    if (data && typeof data === 'object') {
      if (res.ok && data.ok) return { ok: true, persisted: Boolean(data.persisted), verified: Boolean(data.verified), rank: data.rank ?? null };
      return { ok: false, error: String(data.error || `http_${res.status}`) };
    }
  } catch {
    /* offline */
  }
  return { ok: false, error: 'network', offline: true };
}

export async function fetchLeaderboard(game: GameId, scope: LeaderScope): Promise<LeaderboardResult | null> {
  try {
    const res = await fetchWithTimeout(`/api/leaderboard?game=${encodeURIComponent(game)}&scope=${scope}`, { headers: { Accept: 'application/json' } }, 4000);
    const data = await readJson<{ entries?: LeaderEntry[]; source?: string; d1?: boolean; day?: string }>(res);
    if (res.ok && data && Array.isArray(data.entries)) {
      return {
        entries: data.entries.map((e, i) => ({ rank: Number(e.rank) || i + 1, player: String(e.player || 'Player'), score: Number(e.score) || 0, day: e.day ? String(e.day) : undefined })),
        source: data.source === 'd1' ? 'd1' : data.source === 'preview' ? 'preview' : 'offline',
        d1: Boolean(data.d1),
        day: data.day || todayUtc(),
      };
    }
  } catch {
    /* offline */
  }
  return null;
}

export interface MembershipStatus {
  enabled: boolean;
  required: boolean;
  member: boolean;
  channel?: string;
  joinUrl?: string;
}

/** Ask the Worker whether the current Telegram user still has to join the forced-join channel. */
export async function checkMembership(): Promise<MembershipStatus | null> {
  const initData = telegramInitData();
  if (!initData) return null;
  try {
    const res = await fetchWithTimeout(
      '/api/telegram/membership',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ initData }),
      },
      4500,
    );
    const data = await readJson<{ ok?: boolean; enabled?: boolean; required?: boolean; member?: boolean; channel?: string; join_url?: string }>(res);
    if (!res.ok || !data?.ok) return null;
    return {
      enabled: Boolean(data.enabled),
      required: Boolean(data.required),
      member: data.member !== false,
      channel: typeof data.channel === 'string' ? data.channel : undefined,
      joinUrl: typeof data.join_url === 'string' ? data.join_url : undefined,
    };
  } catch {
    return null;
  }
}
