#!/usr/bin/env node
/**
 * MICRO ARCADE — end-to-end smoke tests (no backend required).
 *
 *   npm run build && npm test
 *
 * Serves ./dist from a throwaway static server (no /api, like a plain static
 * host), then drives Chromium through Playwright:
 *   hub → how-it-works modal → language switch → all five games → results →
 *   local leaderboard + personal bests → replay → pause → mobile portrait.
 *
 * Env:
 *   CHROME_PATH=/path/to/chrome   override the browser binary
 *   SMOKE_SHOTS=/some/dir         also save PNG screenshots there
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SHOTS = process.env.SMOKE_SHOTS || '';
const GAMES = ['kabob', 'tornado', 'sumo', 'echo', 'woolly'];

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('dist/index.html is missing — run `npm run build` first.');
  process.exit(1);
}
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// ── Tiny static file server (mimics Workers Static Assets, no API) ─────────
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'static_preview' }));
    return;
  }
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(DIST, rel));
  if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    // SPA fallback
    res.writeHead(200, { 'Content-Type': MIME['.html'] });
    res.end(fs.readFileSync(path.join(DIST, 'index.html')));
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const PORT = server.address().port;
const BASE = `http://127.0.0.1:${PORT}/`;

// ── Browser binary discovery ───────────────────────────────────────────────
function findChrome() {
  const candidates = [process.env.CHROME_PATH, process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE].filter(Boolean);
  const cacheRoot = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(os.homedir(), '.cache', 'ms-playwright');
  try {
    const dirs = fs
      .readdirSync(cacheRoot)
      .filter((d) => d.startsWith('chromium-'))
      .sort()
      .reverse();
    for (const d of dirs) candidates.push(path.join(cacheRoot, d, 'chrome-linux', 'chrome'), path.join(cacheRoot, d, 'chrome-linux64', 'chrome'));
  } catch {
    /* cache dir missing */
  }
  candidates.push('/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable');
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

let passed = 0;
let failed = 0;
const failures = [];
function check(name, cond, extra = '') {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    failures.push(`${name}${extra ? ` — ${extra}` : ''}`);
    console.error(`  ✗ ${name}${extra ? ` — ${extra}` : ''}`);
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const executablePath = findChrome();
if (!executablePath) {
  console.error('No Chromium binary found. Set CHROME_PATH to a Chromium/Chrome executable.');
  server.close();
  process.exit(1);
}
const browser = await chromium.launch({
  headless: true,
  executablePath,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--disable-dev-shm-usage',
    '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required',
  ],
});

const consoleErrors = [];
async function newPage(viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce', ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => consoleErrors.push(`[pageerror] ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) consoleErrors.push(`[console] ${m.text()}`);
  });
  // The Telegram SDK comes from telegram.org; the app must work even if it never loads.
  await page.route('https://telegram.org/**', (route) => route.abort());
  return { ctx, page };
}
const state = (page) => page.evaluate(() => window.__MICRO_ARCADE__?.getState?.() ?? null);
async function waitLoaded(page, timeout = 12000) {
  await page.waitForFunction(() => {
    const s = window.__MICRO_ARCADE__?.getState?.();
    return Boolean(s && s.host && !s.host.loading);
  }, { timeout });
}
async function shot(page, name) {
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
const overflowX = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

try {
  // ══════════════════════════════════════════════════════════════════════
  console.log(`\nMICRO ARCADE smoke tests → ${BASE}\n`);
  const { ctx, page } = await newPage({ width: 1280, height: 800 });

  // ── Hub ───────────────────────────────────────────────────────────────
  console.log('hub');
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.game-card', { timeout: 10000 });
  await sleep(900);
  check('hub renders five game cards', (await page.locator('.game-card').count()) === 5);
  check('every card links to its route', await page.evaluate(() => {
    const ids = [...document.querySelectorAll('.game-card')].map((a) => a.getAttribute('href'));
    return ['kabob', 'tornado', 'sumo', 'echo', 'woolly'].every((g) => ids.includes(`#/play/${g}`));
  }));
  check('hero headline carries the promise', (await page.locator('.hero-title').innerText()).replace(/\s+/g, ' ').includes('0 SERVERS'));
  await page.waitForFunction(() => document.querySelector('[data-ref="apiPill"]')?.textContent?.includes('Static preview'), { timeout: 6000 }).catch(() => {});
  check('API pill falls back to static preview when Worker is absent', (await page.locator('[data-ref="apiPill"]').innerText()).toLowerCase().includes('static preview'));
  check('no horizontal overflow on desktop hub', (await overflowX(page)) <= 1);
  await shot(page, '01-hub-desktop');

  // how-it-works modal
  await page.click('.hero-actions [data-action="how"]');
  await page.waitForSelector('.how-card');
  check('how-it-works modal opens with 4 steps', (await page.locator('.how-step').count()) === 4);
  check('modal live status reports preview mode', (await page.locator('.how-live').innerText()).toLowerCase().includes('static preview'));
  await shot(page, '02-how-it-works');
  await page.keyboard.press('Escape');
  await sleep(150);
  check('Escape closes the modal', (await page.locator('.how-card').count()) === 0);

  // language switch → RTL Persian
  await page.click('[data-action="lang"]');
  await sleep(250);
  check('language toggle sets html lang=fa dir=rtl', (await page.evaluate(() => document.documentElement.lang === 'fa' && document.documentElement.dir === 'rtl')));
  check('Persian hub copy is rendered', (await page.locator('.hero-title').innerText()).includes('بازی کوچک'));
  check('no horizontal overflow on Persian hub', (await overflowX(page)) <= 1);
  await shot(page, '03-hub-persian');
  await page.click('[data-action="lang"]');
  await sleep(250);
  check('language toggle returns to English LTR', (await page.evaluate(() => document.documentElement.lang === 'en' && document.documentElement.dir === 'ltr')));

  // sound toggle persists
  const soundBefore = await page.evaluate(() => window.__MICRO_ARCADE__.getStore().settings.muted);
  await page.click('[data-action="sound"]');
  await sleep(120);
  const soundAfter = await page.evaluate(() => window.__MICRO_ARCADE__.getStore().settings.muted);
  check('sound toggle flips and persists the mute setting', soundBefore !== soundAfter);
  await page.click('[data-action="sound"]');
  await sleep(120);

  // ── Games ─────────────────────────────────────────────────────────────
  for (const id of GAMES) {
    console.log(`game: ${id}`);
    if ((await state(page))?.showingGame) {
      // navigate back to hub via the in-game back button
      await page.click('[data-act="back"]');
      await page.waitForSelector('.game-card');
    }
    await page.click(`.game-card[data-game="${id}"]`);
    await waitLoaded(page);
    await sleep(350);
    let s = await state(page);
    check(`${id}: route + host active`, s.showingGame && s.hostId === id && s.host.game === id);
    check(`${id}: runs offline without a Worker`, s.host.online === false && s.online === false);
    const canvas = await page.locator('#arcade-canvas').boundingBox();
    check(`${id}: canvas is visible and sized`, Boolean(canvas && canvas.width > 100 && canvas.height > 200));

    if (id === 'kabob') {
      await sleep(1700);
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press(['Digit1', 'Digit2', 'Digit3', 'Space'][i % 4]);
        await sleep(140);
      }
      await sleep(250);
      s = await state(page);
      check('kabob: keyboard flips do not crash or end the run', s.host.finished === false && s.host.sheet === 'none');
      await shot(page, '04-kabob-play');
      // pointer tap on the top skewer lane
      if (canvas) await page.mouse.click(canvas.x + canvas.width * 0.5, canvas.y + canvas.height * 0.33);
      await sleep(250);
      check('kabob: pointer taps are accepted', (await state(page)).host.finished === false);
      await page.evaluate(() => window.__MICRO_ARCADE__.qaFinish(642));
      await sleep(700);
      s = await state(page);
      check('kabob: finish opens the result sheet with the right score', s.host.finished === true && s.host.sheet === 'result' && s.host.score === 642);
      await shot(page, '05-kabob-result');
    } else if (id === 'tornado') {
      await page.keyboard.press('KeyB'); // QA autopilot
      await sleep(2400);
      s = await state(page);
      check('tornado: autopilot grows the storm without an early ending', s.host.finished === false);
      await shot(page, '06-tornado-play');
      await page.evaluate(() => window.__MICRO_ARCADE__.qaFinish(2460));
      await sleep(700);
      s = await state(page);
      check('tornado: finish opens the result sheet', s.host.finished === true && s.host.sheet === 'result' && s.host.score === 2460);
      await shot(page, '07-tornado-result');
    } else if (id === 'sumo') {
      await page.keyboard.press('KeyB');
      await sleep(3200);
      s = await state(page);
      check('sumo: autopilot fights through the intro', s.host.finished === false);
      await shot(page, '08-sumo-play');
      await page.evaluate(() => window.__MICRO_ARCADE__.qaFinish(1550));
      await sleep(700);
      s = await state(page);
      check('sumo: finish opens the result sheet', s.host.finished === true && s.host.sheet === 'result' && s.host.score === 1550);
      await shot(page, '09-sumo-result');
    } else if (id === 'echo') {
      await page.keyboard.press('KeyB');
      await sleep(2400);
      s = await state(page);
      check('echo: autopilot flies and reveals the cave', s.host.finished === false);
      await shot(page, '10-echo-play');
      await page.evaluate(() => window.__MICRO_ARCADE__.qaFinish(512));
      await sleep(700);
      s = await state(page);
      check('echo: finish opens the result sheet', s.host.finished === true && s.host.sheet === 'result' && s.host.score === 512);
      await shot(page, '11-echo-result');
    } else if (id === 'woolly') {
      await sleep(300);
      await shot(page, '12-woolly-start');
      for (let round = 0; round < 3; round++) {
        const sheared = await page.evaluate(() => window.__MICRO_ARCADE__.qaAutoShear());
        if (round === 0) check('woolly: clipper helper works', sheared === true);
        await sleep(120);
        await page.keyboard.press('Space'); // DONE
        await sleep(450);
        if (round === 0) await shot(page, '13-woolly-judge');
        await page.waitForFunction((r) => {
          const h = window.__MICRO_ARCADE__?.getState?.().host;
          return h && (h.finished || (h.sheet === 'none' && !h.finished));
        }, round, { timeout: 6000 }).catch(() => {});
        await sleep(round < 2 ? 2250 : 2450);
      }
      await page.waitForFunction(() => window.__MICRO_ARCADE__?.getState?.().host?.finished === true, { timeout: 5000 }).catch(() => {});
      await sleep(500);
      s = await state(page);
      check('woolly: three clean sheep finish the run', s.host.finished === true && s.host.sheet === 'result', JSON.stringify(s.host));
      check('woolly: precision + speed bonus adds up (≈333)', s.host.score >= 300 && s.host.score <= 340, `score ${s.host.score}`);
      await shot(page, '14-woolly-result');
    }

    // result sheet common checks
    if (id !== 'woolly') {
      await page.waitForSelector('.result-board');
    }
    const sheetText = await page.locator('.sheet').innerText();
    check(`${id}: result sheet shows local leaderboard`, sheetText.includes('LEADERBOARD') && sheetText.includes('THIS DEVICE'));
    check(`${id}: local run badge is shown`, (await page.locator('[data-ref="badge"]').innerText()).includes('LOCAL RUN'));
    check(`${id}: submit is disabled offline`, await page.locator('[data-ref="submitBtn"]').isDisabled());
    check(`${id}: name input is disabled offline`, await page.locator('#rc-name').isDisabled());
    check(`${id}: result sheet shows play again + share`, (await page.locator('.result-actions .abtn').count()) === 2);
    check(`${id}: no horizontal overflow in result sheet`, (await overflowX(page)) <= 1);

    // replay from the result sheet re-arms a fresh run
    if (id !== 'woolly') {
      await page.click('.result-actions [data-action="again"]');
      await page.waitForFunction(() => {
        const h = window.__MICRO_ARCADE__?.getState?.().host;
        return h && h.finished === false && h.sheet === 'none';
      }, { timeout: 8000 });
      check(`${id}: play again starts a fresh run`, (await state(page)).host.finished === false);
    }
  }

  // ── Pause + resume + exit ─────────────────────────────────────────────
  console.log('flow');
  await page.click('.result-actions [data-action="again"]').catch(() => {});
  await waitLoaded(page);
  await sleep(500);
  await page.keyboard.press('Escape');
  await sleep(350);
  let s = await state(page);
  check('Escape opens the pause sheet', s.host.paused === true && s.host.sheet === 'pause');
  check('pause sheet explains the game', (await page.locator('.pause-howto').innerText()).length > 40);
  await shot(page, '15-pause');
  await page.keyboard.press('Escape');
  await sleep(250);
  s = await state(page);
  check('Escape resumes the game', s.host.paused === false && s.host.sheet === 'none');
  await page.click('[data-act="pause"]');
  await sleep(300);
  await page.click('[data-action="quit"]');
  await page.waitForSelector('.game-card');
  s = await state(page);
  check('“all games” in pause returns to the hub', s.showingGame === false && s.hash === '#/');

  // hub best chips now reflect the session
  const woollyBest = await page.locator('.gc-woolly .gc-best b').innerText().catch(() => '');
  check('hub shows the persisted personal best for Woolly Barber', /3[0-4]\d/.test(woollyBest.replace(/,/g, '')), `chip: ${woollyBest}`);

  // reload: localStorage persistence survives
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.game-card');
  await sleep(400);
  const bestAfterReload = await page.locator('.gc-kabob .gc-best b').innerText();
  check('personal best survives a page reload', bestAfterReload.replace(/,/g, '') === '642', `chip: ${bestAfterReload}`);

  // deep link to a game and browser back to the hub
  await page.goto(`${BASE}#/play/echo`, { waitUntil: 'domcontentloaded' });
  await waitLoaded(page);
  check('deep link #/play/echo boots directly into the game', (await state(page)).hostId === 'echo');
  const savedLocal = await page.evaluate(() => window.__MICRO_ARCADE__.getStore().localScores.echo.length);
  check('local score history is recorded', savedLocal >= 1);
  await page.goto(`${BASE}#/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.game-card');
  check('navigating to #/ tears the game down', (await state(page)).showingGame === false);
  await ctx.close();

  // ── Mobile portrait ───────────────────────────────────────────────────
  console.log('mobile portrait');
  const { ctx: mctx, page: m } = await newPage({ width: 390, height: 844 }, { deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await m.goto(BASE, { waitUntil: 'domcontentloaded' });
  await m.waitForSelector('.game-card', { timeout: 10000 });
  await sleep(700);
  check('mobile: hub has no horizontal overflow', (await overflowX(m)) <= 1);
  check('mobile: hero actions are tappable', (await m.locator('.hero-actions .btn').first().boundingBox()).height >= 40);
  await shot(m, '16-hub-mobile');
  await m.click('.game-card[data-game="sumo"]');
  await waitLoaded(m);
  await sleep(600);
  const stageBox = await m.locator('.game-stage').boundingBox();
  check('mobile: game stage is full-bleed portrait', Boolean(stageBox && stageBox.width >= 389 && stageBox.width <= 391 && stageBox.height >= 843 && stageBox.height <= 845), JSON.stringify(stageBox));
  await m.keyboard.press('KeyB');
  await sleep(2400);
  await shot(m, '17-sumo-mobile');
  await m.evaluate(() => window.__MICRO_ARCADE__.qaFinish(1337));
  await sleep(800);
  check('mobile: result sheet opens and fits the viewport', await m.evaluate(() => {
    const sheet = document.querySelector('.sheet');
    if (!sheet) return false;
    const r = sheet.getBoundingClientRect();
    return r.left >= -1 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1 && sheet.scrollHeight >= 100;
  }));
  await shot(m, '18-result-mobile');
  // touch: tap play again
  await m.tap('.result-actions [data-action="again"]');
  await m.waitForFunction(() => {
    const h = window.__MICRO_ARCADE__?.getState?.().host;
    return h && h.finished === false && h.sheet === 'none';
  }, { timeout: 8000 });
  check('mobile: tap on play again restarts the game', (await state(m)).host.finished === false);
  await mctx.close();

  // ── Mobile landscape ──────────────────────────────────────────────────
  console.log('mobile landscape');
  const { ctx: lctx, page: l } = await newPage({ width: 844, height: 390 }, { deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await l.goto(`${BASE}#/play/echo`, { waitUntil: 'domcontentloaded' });
  await waitLoaded(l);
  await sleep(700);
  const landStage = await l.locator('.game-stage').boundingBox();
  check('landscape: stage fills the height and stays on-screen', Boolean(landStage && landStage.height >= 388 && landStage.height <= 391 && landStage.x >= -1 && landStage.x + landStage.width <= 845), JSON.stringify(landStage));
  await shot(l, '19-echo-landscape');
  await lctx.close();

  console.log('console');
  check('no uncaught page errors or console errors during the run', consoleErrors.length === 0, consoleErrors.slice(0, 4).join(' || '));
} catch (err) {
  failed++;
  failures.push(`Unhandled: ${err.message}`);
  console.error('\nUnhandled test error:', err);
} finally {
  await browser.close().catch(() => {});
  server.close();
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) {
  console.log('Failures:\n  - ' + failures.join('\n  - '));
  process.exit(1);
}
console.log('✓ MICRO ARCADE smoke tests passed\n');
