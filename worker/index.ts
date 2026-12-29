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
 *   POST /api/telegram/membership   → verifies initData + checks optional forced channel join
 *   "🛠 Admin panel" inline button in the bot → button-driven admin panel (ADMIN_IDS secret)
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
  /** Optional comma-separated numeric Telegram user IDs allowed to use the admin panel. */
  ADMIN_IDS?: string;
  /** Optional defaults for forced channel membership (the admin panel stores overrides in D1). */
  FORCE_JOIN_ENABLED?: string;
  FORCE_JOIN_CHANNEL?: string;
  FORCE_JOIN_URL?: string;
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
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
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
    telegramApi(token, 'setWebhook', { url: webhookUrl, secret_token: secret, allowed_updates: ['message', 'callback_query'] }),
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

/** Refresh webhook registration so inline-button callbacks (callback_query) are always delivered. */
async function ensureTelegramWebhook(token: string, origin: string): Promise<boolean> {
  if (!origin.startsWith('https://')) return false;
  const secret = await webhookSecret(token);
  const res = await telegramApi(token, 'setWebhook', {
    url: `${origin}/api/telegram/webhook`,
    secret_token: secret,
    allowed_updates: ['message', 'callback_query'],
  });
  return res.ok;
}

interface TelegramUser {
  id?: number;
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

interface TelegramCallbackQuery {
  id?: string;
  data?: string;
  from?: TelegramUser;
  message?: { message_id?: number; chat?: { id?: number; type?: string } };
}

interface TelegramUpdate {
  update_id?: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

// ── Admin panel & forced channel join ──────────────────────────────────────

function parseBool(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  return typeof value === 'string' && ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
}

function parseAdminIds(env: Env): Set<number> {
  const ids = new Set<number>();
  const raw = typeof env.ADMIN_IDS === 'string' ? env.ADMIN_IDS : '';
  for (const part of raw.split(/[\s,;]+/)) {
    const n = Number(part.trim());
    if (Number.isInteger(n) && n > 0) ids.add(n);
  }
  return ids;
}

function isFa(user: TelegramUser | undefined): boolean {
  return (user?.language_code || '').toLowerCase().startsWith('fa');
}

interface ForceJoinConfig {
  enabled: boolean;
  channel: string;
  url: string;
}

function normalizeChannel(raw: string): string | null {
  const value = raw.trim();
  if (/^@[A-Za-z0-9_]{4,64}$/.test(value) || /^-[0-9]{5,}$/.test(value)) return value;
  return null;
}

function normalizeJoinUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return '';
  if (/^https:\/\/t\.me\/[A-Za-z0-9_+\-/]+$/.test(value)) return value;
  return null;
}

async function loadForceJoin(env: Env): Promise<ForceJoinConfig> {
  let enabled = parseBool(env.FORCE_JOIN_ENABLED);
  let channel = (env.FORCE_JOIN_CHANNEL || '').trim();
  let url = (env.FORCE_JOIN_URL || '').trim();
  if (env.DB) {
    try {
      await ensureSchema(env.DB);
      const res = await env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('force_join_enabled','force_join_channel','force_join_url')").all<{ key: string; value: string }>();
      for (const row of res.results || []) {
        if (row.key === 'force_join_enabled') enabled = parseBool(row.value);
        else if (row.key === 'force_join_channel') channel = row.value || '';
        else if (row.key === 'force_join_url') url = row.value || '';
      }
    } catch {
      /* fall back to env defaults */
    }
  }
  if (!url && channel.startsWith('@')) url = `https://t.me/${channel.slice(1)}`;
  return { enabled, channel, url };
}

async function saveSetting(env: Env, key: string, value: string): Promise<boolean> {
  if (!env.DB) return false;
  await ensureSchema(env.DB);
  await env.DB.prepare('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at')
    .bind(key, value, new Date().toISOString())
    .run();
  return true;
}

const PENDING_ADMIN_TTL_MS = 10 * 60 * 1000;

async function setPendingAdmin(env: Env, userId: number, action: 'setchannel' | 'seturl'): Promise<boolean> {
  if (!env.DB) return false;
  try {
    await ensureSchema(env.DB);
    await env.DB.prepare('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at')
      .bind(`pending_admin_${userId}`, JSON.stringify({ action, ts: Date.now() }), new Date().toISOString())
      .run();
    return true;
  } catch {
    return false;
  }
}

async function getPendingAdmin(env: Env, userId: number): Promise<'setchannel' | 'seturl' | null> {
  if (!env.DB) return null;
  try {
    await ensureSchema(env.DB);
    const row = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(`pending_admin_${userId}`).first<{ value: string }>();
    if (!row?.value) return null;
    const parsed = JSON.parse(row.value) as { action?: string; ts?: number };
    if ((parsed.action !== 'setchannel' && parsed.action !== 'seturl') || !parsed.ts || Date.now() - parsed.ts > PENDING_ADMIN_TTL_MS) {
      await clearPendingAdmin(env, userId);
      return null;
    }
    return parsed.action;
  } catch {
    return null;
  }
}

async function clearPendingAdmin(env: Env, userId: number): Promise<void> {
  if (!env.DB) return;
  try {
    await ensureSchema(env.DB);
    await env.DB.prepare('DELETE FROM settings WHERE key = ?').bind(`pending_admin_${userId}`).run();
  } catch {
    /* ignore */
  }
}

async function checkChannelMember(token: string, channel: string, userId: number): Promise<boolean | null> {
  const res = await telegramApi(token, 'getChatMember', { chat_id: channel, user_id: userId });
  if (!res.ok) return null;
  const r = res.result as { status?: string; is_member?: boolean } | undefined;
  if (r?.status === 'creator' || r?.status === 'administrator' || r?.status === 'member') return true;
  if (r?.status === 'restricted') return Boolean(r.is_member);
  return false;
}

/** Verify Telegram WebApp initData HMAC (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app). */
async function verifyInitData(initData: string, botToken: string): Promise<TelegramUser | null> {
  if (!initData || initData.length > 8192) return null;
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(initData);
  } catch {
    return null;
  }
  const hash = params.get('hash');
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return null;
  const pairs: string[] = [];
  for (const [k, v] of params) if (k !== 'hash') pairs.push(`${k}=${v}`);
  pairs.sort();
  const dataCheck = pairs.join('\n');
  const webAppKey = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const secret = new Uint8Array(await crypto.subtle.sign('HMAC', webAppKey, enc.encode(botToken)));
  const dataKey = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', dataKey, enc.encode(dataCheck)));
  const hex = Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join('');
  if (!sameString(hex, hash.toLowerCase())) return null;
  const userRaw = params.get('user');
  if (!userRaw) return null;
  try {
    const user = JSON.parse(userRaw) as { id?: unknown; first_name?: unknown; username?: unknown };
    const id = Number(user.id);
    if (!Number.isInteger(id) || id <= 0) return null;
    return {
      id,
      first_name: typeof user.first_name === 'string' ? user.first_name : '',
      username: typeof user.username === 'string' ? user.username : '',
    };
  } catch {
    return null;
  }
}

function adminPanelPayload(lang: 'fa' | 'en', cfg: ForceJoinConfig, hasDb: boolean): { text: string; reply_markup: { inline_keyboard: Array<Array<Record<string, unknown>>> } } {
  const fa = lang === 'fa';
  const status = cfg.enabled ? (fa ? '✅ فعال' : '✅ on') : (fa ? '⛔ غیرفعال' : '⛔ off');
  const text = fa
    ? `🛠 پنل ادمین میکرو آرکید\n\nعضویت اجباری کانال: ${status}\nکانال: ${cfg.channel || '—'}\nلینک عضویت: ${cfg.url || '—'}\nذخیره‌سازی: ${hasDb ? 'D1 متصل ✅' : 'D1 وصل نیست ❌'}\n\nاز دکمه‌های زیر استفاده کن.`
    : `🛠 Micro Arcade admin panel\n\nForced channel join: ${status}\nChannel: ${cfg.channel || '—'}\nJoin link: ${cfg.url || '—'}\nStorage: ${hasDb ? 'D1 connected ✅' : 'D1 not connected ❌'}\n\nUse the buttons below.`;
  return {
    text,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: cfg.enabled ? (fa ? '⛔ غیرفعال کردن عضویت اجباری' : '⛔ Disable forced join') : (fa ? '✅ فعال کردن عضویت اجباری' : '✅ Enable forced join'),
            callback_data: 'adm:toggle',
          },
        ],
        [
          { text: fa ? '📢 تنظیم کانال' : '📢 Set channel', callback_data: 'adm:setchannel' },
          { text: fa ? '🔗 تنظیم لینک عضویت' : '🔗 Set join link', callback_data: 'adm:seturl' },
        ],
        [
          { text: fa ? '🔄 بروزرسانی' : '🔄 Refresh', callback_data: 'adm:refresh' },
          { text: fa ? '✖️ بستن' : '✖️ Close', callback_data: 'adm:close' },
        ],
      ],
    },
  };
}

async function showAdminPanel(token: string, env: Env, chatId: number, lang: 'fa' | 'en', editMessageId?: number, notice = ''): Promise<boolean> {
  const cfg = await loadForceJoin(env);
  const panel = adminPanelPayload(lang, cfg, Boolean(env.DB));
  const text = notice ? `${notice}\n\n${panel.text}` : panel.text;
  if (editMessageId) {
    const edited = await telegramApi(token, 'editMessageText', {
      chat_id: chatId,
      message_id: editMessageId,
      text,
      reply_markup: panel.reply_markup,
    });
    if (edited.ok) return true;
  }
  const sent = await telegramApi(token, 'sendMessage', { chat_id: chatId, text, reply_markup: panel.reply_markup });
  return sent.ok;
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

async function sendBotReply(token: string, chatId: number, from: TelegramUser | undefined, kind: 'start' | 'play' | 'help' | 'other', origin: string, isAdmin = false): Promise<boolean> {
  const lang: 'fa' | 'en' = isFa(from) ? 'fa' : 'en';
  const firstName = typeof from?.first_name === 'string' ? from.first_name.trim().slice(0, 40) : '';
  const button = { text: lang === 'fa' ? '🎮 بازی' : '🎮 Play', web_app: { url: `${origin}/` } };
  const rows: Array<Array<Record<string, unknown>>> = [[button]];
  if (isAdmin) rows.push([{ text: lang === 'fa' ? '🛠 پنل ادمین' : '🛠 Admin panel', callback_data: 'adm:open' }]);
  const sent = await telegramApi(token, 'sendMessage', {
    chat_id: chatId,
    text: botReply(firstName, lang, kind),
    reply_markup: { inline_keyboard: rows },
    disable_web_page_preview: true,
  });
  return sent.ok;
}

async function sendJoinGate(token: string, chatId: number, lang: 'fa' | 'en', cfg: ForceJoinConfig): Promise<boolean> {
  const fa = lang === 'fa';
  const rows: Array<Array<Record<string, unknown>>> = [];
  if (cfg.url) rows.push([{ text: fa ? '📢 عضویت در کانال' : '📢 Join the channel', url: cfg.url }]);
  rows.push([{ text: fa ? '✅ عضو شدم، بررسی کن' : '✅ I joined — check again', callback_data: 'fj:check' }]);
  const sent = await telegramApi(token, 'sendMessage', {
    chat_id: chatId,
    text: fa
      ? 'برای استفاده از بازی اول باید عضو کانال ما بشی 👇\nبعد از عضویت، دکمهٔ «عضو شدم» رو بزن.'
      : 'To use the game, join our channel first 👇\nAfter joining, tap “I joined”.',
    reply_markup: { inline_keyboard: rows },
  });
  return sent.ok;
}

async function handleTelegramCallback(token: string, env: Env, cq: TelegramCallbackQuery, url: URL): Promise<Response> {
  const data = typeof cq.data === 'string' ? cq.data : '';
  const user = cq.from;
  const userId = typeof user?.id === 'number' ? user.id : 0;
  const lang: 'fa' | 'en' = isFa(user) ? 'fa' : 'en';
  const fa = lang === 'fa';
  const chatId = typeof cq.message?.chat?.id === 'number' ? cq.message.chat.id : 0;
  const messageId = typeof cq.message?.message_id === 'number' ? cq.message.message_id : undefined;
  const cqId = typeof cq.id === 'string' ? cq.id : '';
  if (!cqId || !userId || !chatId) return json({ ok: true, ignored: true });
  const adminIds = parseAdminIds(env);

  if (data === 'fj:check') {
    const cfg = await loadForceJoin(env);
    if (!cfg.enabled || !cfg.channel) {
      await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? 'عضویت اجباری فعال نیست.' : 'Forced join is off.' });
      return json({ ok: true, handled: 'fj_check' });
    }
    if (adminIds.has(userId)) {
      await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? '✅ ادمین از عضویت اجباری معاف است.' : '✅ Admins skip forced join.' });
      await sendBotReply(token, chatId, user, 'start', url.origin, true);
      return json({ ok: true, handled: 'fj_check' });
    }
    const member = await checkChannelMember(token, cfg.channel, userId);
    if (member === true) {
      await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? '✅ عضویتت تأیید شد!' : '✅ Membership confirmed!' });
      if (messageId) {
        await telegramApi(token, 'editMessageReplyMarkup', { chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } });
      }
      await sendBotReply(token, chatId, user, 'start', url.origin);
    } else {
      await telegramApi(token, 'answerCallbackQuery', {
        callback_query_id: cqId,
        text:
          member === false
            ? fa
              ? 'هنوز عضو کانال نشدی!'
              : 'You have not joined the channel yet!'
            : fa
              ? 'نتونستم عضویتت رو چک کنم؛ کمی بعد دوباره امتحان کن.'
              : 'Could not check membership yet; try again in a moment.',
        show_alert: true,
      });
    }
    return json({ ok: true, handled: 'fj_check' });
  }

  if (data.startsWith('adm:')) {
    if (!adminIds.has(userId)) {
      await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? '⛔ دسترسی نداری.' : '⛔ Not allowed.', show_alert: true });
      return json({ ok: true, handled: 'admin_denied' });
    }
    const cfg = await loadForceJoin(env);
    if (data === 'adm:open') {
      await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId });
      await showAdminPanel(token, env, chatId, lang);
      return json({ ok: true, handled: 'admin_open' });
    }
    if (data === 'adm:toggle') {
      if (!env.DB) {
        await telegramApi(token, 'answerCallbackQuery', {
          callback_query_id: cqId,
          text: fa ? 'D1 وصل نیست؛ برای ذخیرهٔ تنظیمات اول D1 را به Worker وصل کن.' : 'D1 is not connected; bind D1 to the Worker to save settings.',
          show_alert: true,
        });
        return json({ ok: true, handled: 'admin_no_db' });
      }
      if (!cfg.enabled && !cfg.channel) {
        await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? 'اول از دکمهٔ «تنظیم کانال» استفاده کن.' : 'Use the “Set channel” button first.', show_alert: true });
        return json({ ok: true, handled: 'admin_no_channel' });
      }
      let saved = true;
      try {
        saved = await saveSetting(env, 'force_join_enabled', cfg.enabled ? 'false' : 'true');
      } catch {
        saved = false;
      }
      if (!saved) {
        await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? 'ذخیره نشد؛ D1 را چک کن.' : 'Could not save; check D1.', show_alert: true });
        return json({ ok: false, error: 'storage_error' }, 503);
      }
      await telegramApi(token, 'answerCallbackQuery', {
        callback_query_id: cqId,
        text: !cfg.enabled ? (fa ? '✅ عضویت اجباری فعال شد.' : '✅ Forced join enabled.') : (fa ? '⛔ عضویت اجباری غیرفعال شد.' : '⛔ Forced join disabled.'),
      });
      await showAdminPanel(token, env, chatId, lang, messageId);
      return json({ ok: true, handled: 'admin_toggle' });
    }
    if (data === 'adm:setchannel') {
      if (!env.DB || !(await setPendingAdmin(env, userId, 'setchannel'))) {
        await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? 'D1 وصل نیست؛ برای ذخیرهٔ تنظیمات اول D1 را به Worker وصل کن.' : 'D1 is not connected; bind D1 to the Worker to save settings.', show_alert: true });
        return json({ ok: true, handled: 'admin_no_db' });
      }
      await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? 'یوزرنیم یا آیدی کانال رو بفرست.' : 'Send the channel username or ID.' });
      await telegramApi(token, 'sendMessage', {
        chat_id: chatId,
        text: fa
          ? '📢 یوزرنیم کانال رو بفرست (مثل @mychannel) یا آیدی عددیش رو (مثل -1001234567890).\nبرای کانال عمومی لینک عضویت خودکار ساخته می‌شه؛ برای کانال خصوصی بعدش از دکمهٔ «تنظیم لینک عضویت» استفاده کن.'
          : '📢 Send the channel username (e.g. @mychannel) or its numeric ID (e.g. -1001234567890).\nPublic channels get an automatic join link; for private channels use “Set join link” next.',
        reply_markup: { inline_keyboard: [[{ text: fa ? '✖️ لغو' : '✖️ Cancel', callback_data: 'adm:cancel' }]] },
      });
      return json({ ok: true, handled: 'admin_setchannel_prompt' });
    }
    if (data === 'adm:seturl') {
      if (!env.DB || !(await setPendingAdmin(env, userId, 'seturl'))) {
        await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? 'D1 وصل نیست؛ برای ذخیرهٔ تنظیمات اول D1 را به Worker وصل کن.' : 'D1 is not connected; bind D1 to the Worker to save settings.', show_alert: true });
        return json({ ok: true, handled: 'admin_no_db' });
      }
      await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? 'لینک عضویت رو بفرست.' : 'Send the join link.' });
      await telegramApi(token, 'sendMessage', {
        chat_id: chatId,
        text: fa ? '🔗 لینک عضویت کانال رو بفرست؛ باید با https://t.me/ شروع بشه (مثل https://t.me/+invite).' : '🔗 Send the channel join link; it must start with https://t.me/ (e.g. https://t.me/+invite).',
        reply_markup: { inline_keyboard: [[{ text: fa ? '✖️ لغو' : '✖️ Cancel', callback_data: 'adm:cancel' }]] },
      });
      return json({ ok: true, handled: 'admin_seturl_prompt' });
    }
    if (data === 'adm:cancel') {
      await clearPendingAdmin(env, userId);
      await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? 'لغو شد.' : 'Cancelled.' });
      await showAdminPanel(token, env, chatId, lang, messageId, fa ? '✖️ لغو شد.' : '✖️ Cancelled.');
      return json({ ok: true, handled: 'admin_cancel' });
    }
    if (data === 'adm:close') {
      await clearPendingAdmin(env, userId);
      await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? 'بسته شد.' : 'Closed.' });
      if (messageId) {
        await telegramApi(token, 'editMessageText', {
          chat_id: chatId,
          message_id: messageId,
          text: fa ? '🛠 پنل ادمین بسته شد.' : '🛠 Admin panel closed.',
          reply_markup: { inline_keyboard: [] },
        });
      }
      return json({ ok: true, handled: 'admin_close' });
    }
    if (data === 'adm:refresh') {
      await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId, text: fa ? 'بروزرسانی شد.' : 'Refreshed.' });
      await showAdminPanel(token, env, chatId, lang, messageId);
      return json({ ok: true, handled: 'admin_refresh' });
    }
  }

  await telegramApi(token, 'answerCallbackQuery', { callback_query_id: cqId });
  return json({ ok: true, ignored: true });
}

/**
 * Telegram webhook: the bot runs right here inside the Worker. Telegram sends
 * updates signed with the derived secret token; we answer /start, /play and
 * /help with a localized message and a button that opens the mini app, handle
 * inline admin-panel callbacks, and enforce optional forced channel join.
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
  if (update?.callback_query) return handleTelegramCallback(token, env, update.callback_query, url);

  const message = update?.message;
  if (!message || !message.chat || typeof message.chat.id !== 'number') return json({ ok: true, ignored: true });
  if (message.chat.type !== 'private' || message.from?.is_bot) return json({ ok: true, ignored: true });
  const text = typeof message.text === 'string' ? message.text.trim() : '';
  if (!text || text.length > 256) return json({ ok: true, ignored: true });

  const user = message.from;
  const userId = typeof user?.id === 'number' ? user.id : 0;
  const lang: 'fa' | 'en' = isFa(user) ? 'fa' : 'en';
  const fa = lang === 'fa';
  const chatId = message.chat.id;
  const cmd = (text.split(/\s+/)[0] || '').toLowerCase().replace(/@[a-z0-9_]+$/i, '');
  const adminIds = parseAdminIds(env);
  const isAdminUser = userId > 0 && adminIds.has(userId);

  // Self-heal old webhooks: if this Worker was deployed before inline buttons existed,
  // callback_query may be missing from allowed_updates. Refresh it on /start or admin messages.
  if (cmd === '/start' || isAdminUser) {
    await ensureTelegramWebhook(token, url.origin);
  }

  // Admin button flows: after pressing "Set channel" / "Set join link" in the panel,
  // the admin's next text message is treated as the value for that action.
  if (isAdminUser) {
    const pending = await getPendingAdmin(env, userId);
    if (pending && !text.startsWith('/')) {
      await clearPendingAdmin(env, userId);
      if (!env.DB) {
        await telegramApi(token, 'sendMessage', { chat_id: chatId, text: fa ? '❌ برای ذخیرهٔ تنظیمات اول D1 را به Worker وصل کن.' : '❌ Bind D1 to the Worker first so settings can be saved.' });
        return json({ ok: true, error: 'storage_error' });
      }
      if (pending === 'setchannel') {
        const bits = text.split(/\s+/);
        const channel = normalizeChannel(bits[0] || '');
        if (!channel) {
          await showAdminPanel(token, env, chatId, lang, undefined, fa ? '❌ کانال معتبر نبود؛ دوباره از دکمهٔ «تنظیم کانال» استفاده کن. مثال: @mychannel یا -1001234567890' : '❌ That channel was not valid; use the “Set channel” button again. Example: @mychannel or -1001234567890');
          return json({ ok: true, replied: 'setchannel_invalid' });
        }
        let joinUrl = '';
        if (bits[1]) {
          const parsedUrl = normalizeJoinUrl(bits[1]);
          if (parsedUrl === null) {
            await showAdminPanel(token, env, chatId, lang, undefined, fa ? '❌ لینک عضویت باید با https://t.me/ شروع بشه.' : '❌ The join link must start with https://t.me/.');
            return json({ ok: true, replied: 'setchannel_bad_url' });
          }
          joinUrl = parsedUrl;
        } else if (channel.startsWith('@')) {
          joinUrl = `https://t.me/${channel.slice(1)}`;
        }
        try {
          await saveSetting(env, 'force_join_channel', channel);
          await saveSetting(env, 'force_join_url', joinUrl);
        } catch {
          await telegramApi(token, 'sendMessage', { chat_id: chatId, text: fa ? '❌ ذخیره نشد؛ D1 را چک کن.' : '❌ Could not save; check D1.' });
          return json({ ok: true, error: 'storage_error' });
        }
        const notice = fa
          ? joinUrl
            ? `✅ کانال ذخیره شد: ${channel}`
            : `✅ کانال ذخیره شد: ${channel}\nℹ️ لینک عضویت خالیه؛ با دکمهٔ «تنظیم لینک عضویت» یک لینک دعوت بگذار.`
          : joinUrl
            ? `✅ Channel saved: ${channel}`
            : `✅ Channel saved: ${channel}\nℹ️ The join link is empty; use “Set join link” to add an invite link.`;
        await showAdminPanel(token, env, chatId, lang, undefined, notice);
        return json({ ok: true, replied: 'setchannel' });
      }
      const urlVal = normalizeJoinUrl(text.split(/\s+/)[0] || '');
      if (urlVal === null || !urlVal) {
        await showAdminPanel(token, env, chatId, lang, undefined, fa ? '❌ لینک معتبر نبود؛ باید با https://t.me/ شروع بشه. دوباره از دکمهٔ «تنظیم لینک عضویت» استفاده کن.' : '❌ That link was not valid; it must start with https://t.me/. Use “Set join link” again.');
        return json({ ok: true, replied: 'seturl_invalid' });
      }
      try {
        await saveSetting(env, 'force_join_url', urlVal);
      } catch {
        await telegramApi(token, 'sendMessage', { chat_id: chatId, text: fa ? '❌ ذخیره نشد؛ D1 را چک کن.' : '❌ Could not save; check D1.' });
        return json({ ok: true, error: 'storage_error' });
      }
      await showAdminPanel(token, env, chatId, lang, undefined, fa ? `✅ لینک عضویت ذخیره شد: ${urlVal}` : `✅ Join link saved: ${urlVal}`);
      return json({ ok: true, replied: 'seturl' });
    }
    if (pending && text.startsWith('/')) await clearPendingAdmin(env, userId);
  }

  if (!isAdminUser && userId > 0) {
    const cfg = await loadForceJoin(env);
    if (cfg.enabled && cfg.channel) {
      const member = await checkChannelMember(token, cfg.channel, userId);
      if (member === false) {
        await sendJoinGate(token, chatId, lang, cfg);
        return json({ ok: true, gated: true });
      }
    }
  }

  const kind = cmd === '/start' ? 'start' : cmd === '/play' ? 'play' : cmd === '/help' ? 'help' : 'other';
  const sent = await sendBotReply(token, chatId, user, kind, url.origin, isAdminUser);
  return json({ ok: true, replied: kind, sent });
}

/** Membership check for the mini app itself: verifies Telegram initData and returns the forced-join state. */
async function handleTelegramMembership(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request);
  if (!body || typeof body.initData !== 'string') return json({ ok: false, error: 'bad_request' }, 400);
  const token = getBotToken(env);
  if (!token) return json({ ok: true, enabled: false, required: false, member: true });

  const user = await verifyInitData(body.initData, token);
  if (!user) return json({ ok: false, error: 'bad_init_data' }, 401);
  const cfg = await loadForceJoin(env);
  if (!cfg.enabled || !cfg.channel) {
    return json({ ok: true, enabled: false, required: false, member: true, channel: cfg.channel, join_url: cfg.url });
  }
  if (user.id && parseAdminIds(env).has(user.id)) {
    return json({ ok: true, enabled: true, required: true, member: true, admin: true, channel: cfg.channel, join_url: cfg.url });
  }
  const member = await checkChannelMember(token, cfg.channel, user.id || 0);
  if (member === null) return json({ ok: false, error: 'telegram_error' }, 502);
  return json({ ok: true, enabled: true, required: true, member, channel: cfg.channel, join_url: cfg.url });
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
  if (request.method === 'POST' && url.pathname === '/api/telegram/membership') return handleTelegramMembership(request, env);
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
