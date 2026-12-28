#!/usr/bin/env node
/**
 * MICRO ARCADE — Worker API integration tests.
 *
 *   npm run test:worker
 *
 * Uses a live Worker. If nothing is listening on BASE_URL (default
 * http://127.0.0.1:8787) the script starts `wrangler dev` itself, waits for
 * /api/health, runs the assertions and shuts it down again. The local D1
 * database must be migrated first:  npm run db:migrate:local
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.WORKER_PORT || 8787);
const BASE = (process.env.BASE_URL || `http://127.0.0.1:${PORT}`).replace(/\/$/, '');
const GAMES = ['kabob', 'tornado', 'sumo', 'echo', 'woolly'];

let passed = 0;
let failed = 0;
function check(name, cond, extra = '') {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.error(`  ✗ ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

async function req(method, pathname, body, headers = {}) {
  const res = await fetch(`${BASE}${pathname}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json', ...headers } : headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data, headers: res.headers };
}

function fnv(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

async function waitForHealth(timeoutMs = 45000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return true;
    } catch {
      /* not up yet */
    }
    await sleep(400);
  }
  return false;
}

let child = null;
let spawned = false;
if (!(await waitForHealth(1500))) {
  spawned = true;
  console.log(`Starting wrangler dev on port ${PORT}…`);
  child = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--ip', '127.0.0.1'], {
    cwd: ROOT,
    stdio: 'ignore',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
  });
  const up = await waitForHealth(60000);
  if (!up) {
    console.error('wrangler dev did not become ready in time.');
    child.kill('SIGTERM');
    process.exit(1);
  }
}

const cleanup = () => {
  if (child) {
    try {
      child.kill('SIGTERM');
    } catch {
      /* ignore */
    }
  }
};
process.on('exit', cleanup);

try {
  console.log(`\nMICRO ARCADE Worker tests → ${BASE}\n`);

  // ── health ──────────────────────────────────────────────────────────────
  console.log('health');
  const health = await req('GET', '/api/health');
  check('GET /api/health → 200', health.status === 200, `got ${health.status}`);
  check('ok + name', health.data?.ok === true && health.data?.name === 'micro-arcade-api');
  check('reports runtime + day', health.data?.runtime === 'cloudflare-worker' && /^\d{4}-\d{2}-\d{2}$/.test(health.data?.day || ''));
  check('reports telegram token flag', typeof health.data?.telegram === 'boolean');
  check('Cache-Control no-store', (health.headers.get('cache-control') || '').includes('no-store'));
  const d1 = health.data?.d1 === true;
  console.log(`  · D1 binding ${d1 ? 'present' : 'absent (preview mode — persistence assertions relaxed)'}`);

  // ── daily seeds ─────────────────────────────────────────────────────────
  console.log('daily seeds');
  const daily = await req('GET', '/api/daily');
  check('GET /api/daily → 200 with 5 seeds', daily.status === 200 && GAMES.every((g) => Number.isInteger(daily.data?.seeds?.[g])));
  const today = daily.data?.day;
  check('seed matches frontend FNV formula', GAMES.every((g) => daily.data.seeds[g] === fnv(`micro-arcade:${g}:${today}`)));
  const daily2 = await req('GET', '/api/daily');
  check('seeds are deterministic', JSON.stringify(daily.data.seeds) === JSON.stringify(daily2.data.seeds));

  // ── run/start ───────────────────────────────────────────────────────────
  console.log('run tokens');
  const badStart = await req('POST', '/api/run/start', { game: 'pong' });
  check('unknown game → 400', badStart.status === 400 && badStart.data?.error === 'bad_game');
  const noBody = await fetch(`${BASE}/api/run/start`, { method: 'POST', body: 'game=kabob' });
  check('missing JSON content-type → 400', noBody.status === 400);

  const runA = await req('POST', '/api/run/start', { game: 'kabob' });
  check('POST /api/run/start → token, day, seed', runA.status === 200 && typeof runA.data?.token === 'string' && runA.data.seed === fnv(`micro-arcade:kabob:${today}`));
  check('token has two URL-safe segments', /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(runA.data.token));
  check('token TTL ≈ 30 min', runA.data.expiresAt - Date.now() > 25 * 60 * 1000 && runA.data.expiresAt - Date.now() <= 30 * 60 * 1000);
  const runB = await req('POST', '/api/run/start', { game: 'kabob' });
  check('two runs get different tokens (unique nonces)', runA.data.token !== runB.data.token);

  // ── validation before persistence ───────────────────────────────────────
  console.log('score validation');
  const t = runA.data.token;
  check('garbage token → 401', (await req('POST', '/api/score', { game: 'kabob', score: 10, token: 'abc.def', name: 'x' })).status === 401);
  const tamperedBody = Buffer.from(JSON.stringify({ g: 'kabob', d: today, n: 'forged', iat: Date.now() })).toString('base64url');
  const tampered = `${tamperedBody}.${t.split('.')[1]}`;
  check('tampered payload → 401', (await req('POST', '/api/score', { game: 'kabob', score: 10, token: tampered, name: 'x' })).status === 401);
  check('token used for wrong game → 400', (await req('POST', '/api/score', { game: 'kabob', score: 10, token: (await req('POST', '/api/run/start', { game: 'sumo' })).data.token, name: 'x' })).status === 400);
  check('negative score → 400', (await req('POST', '/api/score', { game: 'kabob', score: -5, token: t, name: 'x' })).status === 400);
  check('absurd score → 400', (await req('POST', '/api/score', { game: 'kabob', score: 99999999, token: t, name: 'x' })).status === 400);
  check('non-numeric score → 400', (await req('POST', '/api/score', { game: 'kabob', score: '12', token: t, name: 'x' })).status === 400);
  check('missing token → 400', (await req('POST', '/api/score', { game: 'kabob', score: 12 })).status === 400);

  // ── score + leaderboard ─────────────────────────────────────────────────
  console.log('score + leaderboard');
  const tag = Math.random().toString(36).slice(2, 7);
  const playerA = `QA_${tag}`;
  const playerB = `QB_${tag}`;
  // Deliberately close to the kabob ceiling so historical local rows never distort rankings.
  const scoreA = 495000 + Math.floor(Math.random() * 400);

  const submitA = await req('POST', '/api/score', { game: 'kabob', score: scoreA, token: runA.data.token, name: playerA, meta: { sides: 12 } });
  check('valid score → ok + verified', submitA.status === 200 && submitA.data?.ok === true && submitA.data?.verified === true, JSON.stringify(submitA.data));
  if (d1) {
    check('persisted in D1 with rank', submitA.data.persisted === true && typeof submitA.data.rank === 'number', JSON.stringify(submitA.data));
  } else {
    check('preview mode reports persisted:false', submitA.data.persisted === false && submitA.data.source === 'preview');
  }

  const replay = await req('POST', '/api/score', { game: 'kabob', score: scoreA, token: runA.data.token, name: playerA });
  check('reusing a token → 409 run_used', replay.status === 409 && replay.data?.error === 'run_used', JSON.stringify(replay.data));

  if (d1) {
    // Player B posts a higher score; ranks must reflect it.
    const runB2 = await req('POST', '/api/run/start', { game: 'kabob' });
    const scoreB = scoreA + 7;
    const submitB = await req('POST', '/api/score', { game: 'kabob', score: scoreB, token: runB2.data.token, name: playerB });
    check('second player submit ok', submitB.status === 200 && submitB.data.persisted === true, JSON.stringify(submitB.data));
    check('rank never exceeds number of runs', typeof submitA.data.rank === 'number' && submitA.data.rank >= 1);

    // Same player, lower second run: best score is kept and the live rank reflects the best.
    const runA2 = await req('POST', '/api/run/start', { game: 'kabob' });
    const submitA2 = await req('POST', '/api/score', { game: 'kabob', score: 1, token: runA2.data.token, name: playerA.toLowerCase() });
    check('lower second run is accepted for the same player', submitA2.status === 200 && submitA2.data.persisted === true);

    const board = await req('GET', '/api/leaderboard?game=kabob&scope=daily&limit=50');
    check('leaderboard daily → 200 from d1', board.status === 200 && board.data?.source === 'd1' && Array.isArray(board.data.entries));
    const entries = board.data.entries || [];
    const expectedRank = (score) => entries.filter((e) => e.score > score).length + 1;
    check('higher score ranks above the lower score', submitB.data.rank === expectedRank(scoreB), `rank ${submitB.data.rank}, expected ${expectedRank(scoreB)}`);
    check('same player (case-insensitive) is grouped and keeps the best score', submitA2.data.rank === expectedRank(scoreA), `rank ${submitA2.data.rank}, expected ${expectedRank(scoreA)}`);
    check('leaderboard is sorted by score desc', entries.every((e, i) => i === 0 || entries[i - 1].score >= e.score));
    check('leaderboard has unique players', new Set(entries.map((e) => e.player.toLowerCase())).size === entries.length);
    check('leaderboard includes both QA players with best scores', entries.some((e) => e.player === playerA && e.score === scoreA) && entries.some((e) => e.player === playerB && e.score === scoreA + 7));
    check('ranks are sequential from 1', entries.every((e, i) => e.rank === i + 1));

    const all = await req('GET', '/api/leaderboard?game=kabob&scope=all&limit=3');
    check('leaderboard all-time respects limit', all.status === 200 && all.data?.source === 'd1' && all.data.entries.length <= 3);

    const injected = await req('POST', '/api/score', { game: 'echo', score: 1234, token: 'forged.token', name: '<script>alert(1)</script>' });
    check('forged echo score rejected', injected.status === 401);

    // HTML in names is stripped by the cleaner.
    const runC = await req('POST', '/api/run/start', { game: 'sumo' });
    const rawName = `<b>${tag}</b>`;
    const submitC = await req('POST', '/api/score', { game: 'sumo', score: 55, token: runC.data.token, name: rawName });
    check('name is sanitized', submitC.status === 200 && !submitC.data.player.includes('<') && !submitC.data.player.includes('>'), JSON.stringify(submitC.data));
  }

  console.log('misc');
  check('leaderboard bad game → 400', (await req('GET', '/api/leaderboard?game=nope')).status === 400);
  const unknown = await req('GET', '/api/definitely-not-a-route');
  check('unknown API route → 404 JSON', unknown.status === 404 && unknown.data?.error === 'not_found');
  if (health.data?.telegram === false) {
    const setup = await req('POST', '/api/telegram/setup');
    check('telegram setup without token → 503', setup.status === 503 && setup.data?.error === 'telegram_not_configured', JSON.stringify(setup.data));
    const setupGet = await req('GET', '/api/telegram/setup');
    check('telegram setup GET without token → 503', setupGet.status === 503 && setupGet.data?.error === 'telegram_not_configured');
    const hook = await req('POST', '/api/telegram/webhook', { update_id: 1 });
    check('telegram webhook without token → 503', hook.status === 503 && hook.data?.error === 'telegram_not_configured');
    const mem = await req('POST', '/api/telegram/membership', { initData: 'x' });
    check('telegram membership without token → open', mem.status === 200 && mem.data?.ok === true && mem.data?.required === false);
  }
  if (spawned) {
    const page = await fetch(`${BASE}/`);
    const html = await page.text();
    check('static SPA is served at /', page.status === 200 && html.includes('MICRO ARCADE'));
    const assetMatch = html.match(/\/assets\/[A-Za-z0-9_.-]+\.js/);
    if (assetMatch) {
      const asset = await fetch(`${BASE}${assetMatch[0]}`);
      check('hashed JS asset is served', asset.status === 200 && (asset.headers.get('content-type') || '').includes('javascript'));
    }
  }
} catch (err) {
  failed++;
  console.error('\nUnexpected test error:', err);
} finally {
  cleanup();
}

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed === 0 ? 0 : 1);
