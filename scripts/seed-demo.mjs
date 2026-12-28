#!/usr/bin/env node
/**
 * Seeds the D1 leaderboard with friendly demo rivals through the public API.
 * Handy for screenshots, trailers and recording a video before real players show up.
 *
 *   BASE_URL=http://127.0.0.1:8787 npm run seed:demo          # local `wrangler dev`
 *   BASE_URL=https://micro-arcade.example.workers.dev npm run seed:demo   # deployed Worker
 *
 * Every score goes through the real /api/run/start → /api/score flow, so the
 * Worker must be running and its D1 database migrated. Names are case-insensitive
 * grouped; running the script twice simply records a second run for each rival.
 */
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8787').replace(/\/$/, '');

const RIVALS = [
  ['kabob', 'Sara', 1840],
  ['kabob', 'Nima', 1290],
  ['kabob', 'Reza', 860],
  ['tornado', 'Nima', 9200],
  ['tornado', 'Sara', 7450],
  ['tornado', 'Mina', 6100],
  ['sumo', 'Sara', 3120],
  ['sumo', 'Nima', 2740],
  ['sumo', 'Reza', 1980],
  ['sumo', 'Mina', 1420],
  ['echo', 'Sara', 980],
  ['echo', 'Reza', 760],
  ['echo', 'Nima', 540],
  ['woolly', 'Mina', 301],
  ['woolly', 'Sara', 268],
  ['woolly', 'Reza', 214],
];

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => null) };
}

try {
  const health = await fetch(`${BASE}/api/health`).then((r) => r.json());
  if (!health.ok) throw new Error('health check failed');
  if (!health.d1) {
    console.error('The Worker is up, but no D1 database is bound — nothing can be stored.');
    process.exit(1);
  }
  console.log(`Seeding demo rivals on ${BASE} …`);
  for (const [game, name, score] of RIVALS) {
    const run = await post('/api/run/start', { game });
    if (!run.data?.token) throw new Error(`run/start failed for ${game}: ${JSON.stringify(run.data)}`);
    const out = await post('/api/score', { game, score, token: run.data.token, name });
    if (!out.data?.ok) throw new Error(`score failed for ${game}/${name}: ${JSON.stringify(out.data)}`);
    console.log(`  ✓ ${game.padEnd(7)} ${name.padEnd(5)} ${String(score).padStart(5)}  rank #${out.data.rank}`);
  }
  console.log('Done. Open the arcade and finish a run to take them down.');
} catch (err) {
  console.error(`\nCould not seed the leaderboard: ${err.message}`);
  console.error(`Is the Worker running at ${BASE}? Try:  npm run worker:dev`);
  process.exit(1);
}
