/**
 * MICRO ARCADE — one tiny Cloudflare Worker.
 *
 *   POST /api/run/start    → signs a one-time daily run token (HMAC-SHA256)
 *   POST /api/score        → verifies the token, writes the score to D1, returns today's rank
 *   GET  /api/leaderboard  → grouped top players for today or all-time
 *   GET  /api/health       → status for the arcade UI (latency + D1 binding check)
 *   GET  /api/daily        → deterministic daily seeds for all five games
 *   GET|POST /api/telegram/setup    → verifies TELEGRAM_BOT_TOKEN, sets the bot webhook + menu button
 *   POST /api/telegram/webhook      → runs the Telegram bot (no polling server needed)
 *
 * Everything else falls through to static assets (the Vite build in ./dist).
 * No bot token, API key or third-party service is required to play. An optional
 * TELEGRAM_BOT_TOKEN secret turns the same Worker into the Telegram bot: opening
 * /api/telegram/setup registers the webhook and the Play menu button, and the
 * bot answers /start, /play and /help with a button that opens the mini app.
 */

export interface Env {
  ASSETS: Fetcher;
  DB?: D1Database;
  /** Optional Worker secret used to sign run tokens. Set with `wrangler secret put ARCADE_SECRET`. */
  ARCADE_SECRET?: string;
  /** Optional Telegram bot token from @BotFather. Set with `wrangler secret put TELEGRAM_BOT_TOKEN`. */
  TELEGRAM_BOT_TOKEN?: string;
}

const GAME_IDS = ['kabob', 'tornado', 'sumo', 'echo', 'woolly'] as const;
type GameId = (typeof GAME_IDS)[number];

const MAX_SCORE: Record<GameId, number> = {
  kabob: 500_000,
  tornado: 120_000,
  sumo: 80_000,
  echo: 80_000,
  woolly: 2_000,
};

const TOKEN_TTL_MS = 30 * 60 * 1000;
const DEV_SECRET = 'micro-arcade-demo-secret-change-me';
const VERSION = '1.0.0';

interface TokenPayload {
  g: GameId;
  d: string; // UTC day the run belongs to
  n: string; // unique nonce (also the DB unique key)
  iat: number;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

function json(data: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...extra,
    },
  });
}

function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function isGameId(value: unknown): value is GameId {
  return typeof value === 'string' && (GAME_IDS as readonly string[]).includes(value);
}

function b64url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64urlDecodeToString(input: string): string {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const bin = atob(input.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return dec.decode(bytes);
}

/** Deterministic daily seed — mirrors localSeed() in src/core/api.ts. */
export function dailySeed(game: GameId, day: string): number {
  const text = `micro-arcade:${game}:${day}`;
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return b64url(new Uint8Array(sig));
}

async function signToken(payload: TokenPayload, secret: string): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = await hmac(secret, body);
  return `${body}.${sig}`;
}

async function verifyToken(token: string, secret: string): Promise<TokenPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = await hmac(secret, body);
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const payload = JSON.parse(b64urlDecodeToString(body)) as Partial<TokenPayload>;
    if (!isGameId(payload.g) || typeof payload.d !== 'string' || typeof payload.n !== 'string' || typeof payload.iat !== 'number') return null;
    return payload as TokenPayload;
  } catch {
    return null;
  }
}

function randomNonce(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
  return out;
}

function cleanName(value: unknown): string {
  if (typeof value !== 'string') return 'Guest';
  const cleaned = value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 14);
  return cleaned || 'Guest';
}

function cleanMeta(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  try {
    const s = JSON.stringify(value);
    if (typeof s !== 'string') return null;
    return s.length > 600 ? s.slice(0, 600) : s;
  } catch {
    return null;
  }
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const type = request.headers.get('content-type') || '';
    if (!type.includes('application/json')) return null;
    const data = await request.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    return data as Record<string, unknown>;
  } catch {
    return null;
  }
}

// ── Schema bootstrap ───────────────────────────────────────────────────────

/**
 * D1 schema, mirrored in migrations/0001_scores.sql.
 * The Worker also applies it lazily (once per isolate) so the single-file
 * dashboard upload works on an empty database without running any SQL by hand.
 */
const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id TEXT NOT NULL UNIQUE,
    game TEXT NOT NULL,
    player TEXT NOT NULL,
    score INTEGER NOT NULL,
    meta TEXT,
    day TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS idx_scores_game_day ON scores (game, day, score DESC, created_at ASC)',
  'CREATE INDEX IF NOT EXISTS idx_scores_game_score ON scores (game, score DESC, created_at ASC)',
  'CREATE INDEX IF NOT EXISTS idx_scores_player_day ON scores (game, day, player)',
];

let schemaPromise: Promise<void> | null = null;

function ensureSchema(db: D1Database): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      for (const sql of SCHEMA_STATEMENTS) await db.prepare(sql).run();
    })().catch((err) => {
      // Let the next request retry instead of caching a broken schema state.
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

// ── Route handlers ─────────────────────────────────────────────────────────

async function handleRunStart(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request);
  if (!body || !isGameId(body.game)) return json({ ok: false, error: 'bad_game' }, 400);
  const game = body.game;
  const day = utcDay();
  const secret = env.ARCADE_SECRET || DEV_SECRET;
  const payload: TokenPayload = { g: game, d: day, n: randomNonce(), iat: Date.now() };
  const token = await signToken(payload, secret);
  return json({
    ok: true,
    game,
    token,
    day,
    seed: dailySeed(game, day),
    expiresAt: payload.iat + TOKEN_TTL_MS,
  });
}

async function handleScore(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request);
  if (!body) return json({ ok: false, error: 'bad_request' }, 400);
  const game = body.game;
  const scoreRaw = body.score;
  const tokenRaw = body.token;
  if (!isGameId(game)) return json({ ok: false, error: 'bad_game' }, 400);
  if (typeof scoreRaw !== 'number' || !Number.isFinite(scoreRaw)) return json({ ok: false, error: 'bad_score' }, 400);
  const score = Math.round(scoreRaw);
  if (score < 0 || score > MAX_SCORE[game]) return json({ ok: false, error: 'score_out_of_range' }, 400);
  if (typeof tokenRaw !== 'string' || tokenRaw.length > 1024) return json({ ok: false, error: 'missing_token' }, 400);

  const secret = env.ARCADE_SECRET || DEV_SECRET;
  const payload = await verifyToken(tokenRaw, secret);
  if (!payload) return json({ ok: false, error: 'bad_token' }, 401);
  const age = Date.now() - payload.iat;
  if (age < -60_000 || age > TOKEN_TTL_MS) return json({ ok: false, error: 'token_expired' }, 401);
  if (payload.g !== game) return json({ ok: false, error: 'game_mismatch' }, 400);

  const player = cleanName(body.name);
  const meta = cleanMeta(body.meta);
  const createdAt = new Date().toISOString();

  if (!env.DB) {
    // The Worker is alive, but no D1 database is attached. The run is still
    // verified; the client falls back to local scores and says so.
    return json({ ok: true, verified: true, persisted: false, rank: null, score, player, day: payload.d, source: 'preview' });
  }

  try {
    await ensureSchema(env.DB);
    await env.DB.prepare('INSERT INTO scores (run_id, game, player, score, meta, day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(payload.n, game, player, score, meta, payload.d, createdAt)
      .run();
  } catch (err) {
    const msg = String(err);
    if (msg.includes('UNIQUE') || msg.includes('constraint')) {
      return json({ ok: false, error: 'run_used' }, 409);
    }
    return json({ ok: false, error: 'storage_error' }, 503);
  }

  let rank: number | null = null;
  try {
    const mine = await env.DB.prepare('SELECT MAX(score) AS best FROM scores WHERE game = ? AND day = ? AND lower(player) = lower(?)')
      .bind(game, payload.d, player)
      .first<{ best: number | null }>();
    const best = mine?.best ?? score;
    const row = await env.DB.prepare(
      `SELECT COUNT(*) + 1 AS rank FROM (
         SELECT lower(player) AS lp, MAX(score) AS best
         FROM scores WHERE game = ? AND day = ?
         GROUP BY lower(player)
       ) WHERE best > ?`,
    )
      .bind(game, payload.d, best)
      .first<{ rank: number | null }>();
    if (row && typeof row.rank === 'number') rank = row.rank;
  } catch {
    rank = null;
  }

  return json({ ok: true, verified: true, persisted: true, rank, score, player, day: payload.d, source: 'd1' });
}

async function handleLeaderboard(url: URL, env: Env): Promise<Response> {
  const game = url.searchParams.get('game');
  const scope = url.searchParams.get('scope') === 'all' ? 'all' : 'daily';
  const limitRaw = Number(url.searchParams.get('limit') || '10');
  const limit = Math.max(1, Math.min(50, Number.isFinite(limitRaw) ? Math.floor(limitRaw) : 10));
  const day = utcDay();
  if (!isGameId(game)) return json({ ok: false, error: 'bad_game' }, 400);
  if (!env.DB) {
    return json({ ok: true, entries: [], source: 'preview', d1: false, day });
  }
  try {
    await ensureSchema(env.DB);
    let rows: Array<{ player: string; score: number; day: string; created: string }> = [];
    if (scope === 'daily') {
      const res = await env.DB.prepare(
        `SELECT player, MAX(score) AS score, day, MIN(created_at) AS created
         FROM scores WHERE game = ? AND day = ?
         GROUP BY lower(player)
         ORDER BY score DESC, created ASC
         LIMIT ?`,
      )
        .bind(game, day, limit)
        .all<{ player: string; score: number; day: string; created: string }>();
      rows = res.results || [];
    } else {
      const res = await env.DB.prepare(
        `SELECT player, MAX(score) AS score, MAX(day) AS day, MIN(created_at) AS created
         FROM scores WHERE game = ?
         GROUP BY lower(player)
         ORDER BY score DESC, created ASC
         LIMIT ?`,
      )
        .bind(game, limit)
        .all<{ player: string; score: number; day: string; created: string }>();
      rows = res.results || [];
    }
    return json({
      ok: true,
      source: 'd1',
      d1: true,
      day,
      scope,
      entries: rows.map((r, i) => ({ rank: i + 1, player: cleanName(r.player), score: Number(r.score) || 0, day: r.day })),
    });
  } catch {
    return json({ ok: false, error: 'query_failed' }, 500);
  }
}

function handleDaily(): Response {
  const day = utcDay();
  const seeds: Record<string, number> = {};
  for (const g of GAME_IDS) seeds[g] = dailySeed(g, day);
  return json({ ok: true, day, seeds });
}

function getBotToken(env: Env): string | null {
  const raw = typeof env.TELEGRAM_BOT_TOKEN === 'string' ? env.TELEGRAM_BOT_TOKEN.trim() : '';
  return raw || null;
}

interface TelegramResult {
  ok?: boolean;
  description?: string;
  result?: unknown;
}

async function telegramApi(token: string, method: string, payload?: unknown): Promise<{ ok: boolean; description?: string; result?: unknown }> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload ?? {}),
    });
    const data = (await res.json().catch(() => null)) as TelegramResult | null;
    if (res.ok && data?.ok) return { ok: true, result: data.result };
    return { ok: false, description: data?.description || `http_${res.status}` };
  } catch {
    return { ok: false, description: 'network_error' };
  }
}

/** Deterministic webhook secret derived from the bot token (never sent to clients). */
async function webhookSecret(token: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(token), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode('micro-arcade-webhook'));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Optional bot-token setup: verifies TELEGRAM_BOT_TOKEN with getMe, registers
 * this Worker as the bot's webhook (so the bot itself runs serverless here),
 * sets the Play menu button and the /play + /help command hints.
 */
async function handleTelegramSetup(env: Env, url: URL): Promise<Response> {
  const token = getBotToken(env);
  if (!token) return json({ ok: false, error: 'telegram_not_configured' }, 503);
  const origin = url.origin;
  if (!origin.startsWith('https://')) return json({ ok: false, error: 'https_required' }, 400);

  const me = await telegramApi(token, 'getMe');
  if (!me.ok) return json({ ok: false, error: 'telegram_error', step: 'getMe', detail: me.description }, 502);

  const secret = await webhookSecret(token);
  const webhookUrl = `${origin}/api/telegram/webhook`;
  const menuButton = { type: 'web_app', text: 'Play', web_app: { url: `${origin}/` } };
  const commands = [
    { command: 'play', description: 'Open the arcade' },
    { command: 'help', description: 'How to play' },
  ];
  const [webhook, menu, hints] = await Promise.all([
    telegramApi(token, 'setWebhook', { url: webhookUrl, secret_token: secret, allowed_updates: ['message'] }),
    telegramApi(token, 'setChatMenuButton', { menu_button: menuButton }),
    telegramApi(token, 'setMyCommands', { commands }),
  ]);
  for (const [step, result] of [['setWebhook', webhook], ['setChatMenuButton', menu], ['setMyCommands', hints]] as const) {
    if (!result.ok) return json({ ok: false, error: 'telegram_error', step, detail: result.description }, 502);
  }

  const bot = (me.result as { username?: string } | undefined)?.username;
  return json({
    ok: true,
    bot: bot ? `@${bot}` : null,
    webhook_url: webhookUrl,
    menu_button: menuButton,
    commands: commands.map((c) => `/${c.command}`),
  });
}

interface TelegramUser {
  first_name?: string;
  username?: string;
  is_bot?: boolean;
  language_code?: string;
}

interface TelegramMessage {
  message_id?: number;
  text?: string;
  chat?: { id?: number; type?: string };
  from?: TelegramUser;
}

interface TelegramUpdate {
  update_id?: number;
  message?: TelegramMessage;
}

function botReply(firstName: string, lang: 'fa' | 'en', kind: 'start' | 'play' | 'help' | 'other'): string {
  const name = firstName ? ` ${firstName}` : '';
  if (lang === 'fa') {
    if (kind === 'start') return `سلام${name}! 🎮 به میکرو آرکید خوش اومدی.\nپنج بازی جمع‌وجور، بدون نصب و بدون سرور. دکمهٔ «بازی» رو بزن و برو!`;
    if (kind === 'play') return 'آماده‌ای؟ 🎮 دکمهٔ «بازی» رو بزن!';
    if (kind === 'help') return 'دکمهٔ «بازی» مینی‌اپ رو باز می‌کنه.\nداخل بازی با یک انگشت یا کیبورد بازی کن؛ زبان، صدا و جدول امتیاز هم همون‌جاست.\nدستورها: /play و /help';
    return 'برای شروع دکمهٔ «بازی» رو بزن 🎮 (یا /help رو بفرست)';
  }
  if (kind === 'start') return `Hey${name}! 🎮 Welcome to Micro Arcade.\nFive quick games, no install and no server. Tap Play and jump in!`;
  if (kind === 'play') return 'Ready? 🎮 Tap Play!';
  if (kind === 'help') return 'The Play button opens the mini app.\nInside, play with one thumb or your keyboard — language, sound and leaderboards are all there.\nCommands: /play and /help';
  return 'Tap Play to jump in 🎮 (or send /help)';
}

/**
 * Telegram webhook: the bot runs right here inside the Worker. Telegram sends
 * updates signed with the derived secret token; we answer /start, /play and
 * /help with a localized message and a button that opens the mini app.
 */
async function handleTelegramWebhook(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'POST' });
  const token = getBotToken(env);
  if (!token) return json({ ok: false, error: 'telegram_not_configured' }, 503);

  const secret = await webhookSecret(token);
  const got = request.headers.get('x-telegram-bot-api-secret-token') || '';
  if (!sameString(secret, got)) return json({ ok: false, error: 'unauthorized' }, 401);

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400);
  }
  const message = update?.message;
  if (!message || !message.chat || typeof message.chat.id !== 'number') return json({ ok: true, ignored: true });
  if (message.chat.type !== 'private' || message.from?.is_bot) return json({ ok: true, ignored: true });
  const text = typeof message.text === 'string' ? message.text.trim() : '';
  if (!text || text.length > 256) return json({ ok: true, ignored: true });

  const lang: 'fa' | 'en' = (message.from?.language_code || '').toLowerCase().startsWith('fa') ? 'fa' : 'en';
  const firstName = typeof message.from?.first_name === 'string' ? message.from.first_name.trim().slice(0, 40) : '';
  const cmd = (text.split(/\s+/)[0] || '').toLowerCase().replace(/@[a-z0-9_]+$/i, '');
  const kind = cmd === '/start' ? 'start' : cmd === '/play' ? 'play' : cmd === '/help' ? 'help' : 'other';
  const button = { text: lang === 'fa' ? '🎮 بازی' : '🎮 Play', web_app: { url: `${url.origin}/` } };
  const sent = await telegramApi(token, 'sendMessage', {
    chat_id: message.chat.id,
    text: botReply(firstName, lang, kind),
    reply_markup: { inline_keyboard: [[button]] },
    disable_web_page_preview: true,
  });
  return json({ ok: true, replied: kind, sent: sent.ok });
}

async function handleApi(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method === 'GET' && url.pathname === '/api/health') {
    return json({
      ok: true,
      name: 'micro-arcade-api',
      version: VERSION,
      day: utcDay(),
      d1: Boolean(env.DB),
      telegram: Boolean(getBotToken(env)),
      runtime: 'cloudflare-worker',
      now: Date.now(),
    });
  }
  if (request.method === 'GET' && url.pathname === '/api/daily') return handleDaily();
  if (request.method === 'GET' && url.pathname === '/api/leaderboard') return handleLeaderboard(url, env);
  if (request.method === 'POST' && url.pathname === '/api/run/start') return handleRunStart(request, env);
  if (request.method === 'POST' && url.pathname === '/api/score') return handleScore(request, env);
  if ((request.method === 'POST' || request.method === 'GET') && url.pathname === '/api/telegram/setup') return handleTelegramSetup(env, url);
  if (url.pathname === '/api/telegram/webhook') return handleTelegramWebhook(request, env, url);
  return json({ ok: false, error: 'not_found' }, 404);
}

export default {
  async fetch(request: Request, env: Env, _ctx?: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { Allow: 'GET, POST, OPTIONS' } });
      try {
        return await handleApi(request, env, url);
      } catch (err) {
        return json({ ok: false, error: 'worker_error', detail: err instanceof Error ? err.message : 'unknown' }, 500);
      }
    }
    // Static assets: Vite build output served straight from Cloudflare's edge.
    if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }
    return new Response('MICRO ARCADE — asset binding is not configured.', { status: 404 });
  },
};
