#!/usr/bin/env node
/**
 * Builds the zero-CLI "dashboard edition" of MICRO ARCADE.
 *
 *   npm run build:all
 *   # → dist/                              (normal Vite build for wrangler / Workers Builds / Pages)
 *   # → dashboard/worker.js              (ONE self-contained file: API + all static assets)
 *
 * The generated file is a complete ES-module Cloudflare Worker. Upload it in the
 * Cloudflare dashboard (Worker → Edit code → replace worker.js → Deploy), bind a D1
 * database as `DB` (optional) and you are done — no terminal, no wrangler, no build
 * step on the user's machine.
 *
 * How it works: every file in dist/ is embedded in the bundle (text as UTF-8 strings,
 * binaries such as woff2 fonts as base64 decoded lazily on first request) and served
 * by the same fetch handler that answers /api/*.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'dashboard');
const OUT_FILE = path.join(OUT_DIR, 'worker.js');
const WORKER_ENTRY = path.join(ROOT, 'worker', 'index.ts');
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version || '1.0.0';

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('dist/index.html not found — run `npm run build` first (or use `npm run build:all`).');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};
const TEXT_EXT = new Set(['.html', '.js', '.mjs', '.css', '.svg', '.json', '.txt', '.webmanifest']);
// Hosting config files that must never be served or embedded.
const SKIP_ROOT = new Set(['_headers', '_redirects', '.DS_Store']);

function walk(dir, base = dir) {
  const out = [];
  for (const name of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) out.push(...walk(full, base));
    else out.push({ full, rel: path.relative(base, full).split(path.sep).join('/') });
  }
  return out;
}

const manifest = {};
let totalRaw = 0;
let textBytes = 0;
let binaryBytes = 0;
let packedBytes = 0;
for (const { full, rel } of walk(DIST)) {
  if (SKIP_ROOT.has(rel)) continue;
  const ext = path.extname(rel).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';
  const buf = fs.readFileSync(full);
  totalRaw += buf.length;
  const isText = TEXT_EXT.has(ext);
  if (isText) {
    textBytes += buf.length;
    // Large text assets are gzip+base64 packed inside the Worker so the generated
    // single-file worker stays compact, keeps a normal line structure and avoids
    // raw HTML/JS newlines inside a giant template literal (Cloudflare Quick Edit friendly).
    if (buf.length >= 2048) {
      const packed = zlib.gzipSync(buf, { level: 9 }).toString('base64');
      packedBytes += packed.length;
      manifest['/' + rel] = [mime, 2, packed];
    } else {
      packedBytes += buf.length;
      manifest['/' + rel] = [mime, 0, buf.toString('utf8')];
    }
  } else {
    binaryBytes += buf.length;
    packedBytes += Math.ceil(buf.length / 3) * 4;
    manifest['/' + rel] = [mime, 1, buf.toString('base64')];
  }
}

const entrySource = `
import baseWorker from ${JSON.stringify(WORKER_ENTRY)};

const ASSET_MANIFEST = ${JSON.stringify(manifest)};

const decodedAssets = new Map();

async function assetBody(pathname, entry) {
  const kind = entry[1];
  if (kind === 0) return entry[2];
  let cached = decodedAssets.get(pathname);
  if (cached) return cached;
  const bin = atob(entry[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (kind === 1) {
    decodedAssets.set(pathname, bytes);
    return bytes;
  }
  // kind 2: gzip-compressed UTF-8 text, decoded lazily and cached per isolate.
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const text = await new Response(stream).text();
  decodedAssets.set(pathname, text);
  return text;
}

async function serveAsset(pathname, method) {
  let key = pathname;
  if (key.endsWith("/")) key += "index.html";
  let entry = ASSET_MANIFEST[key];
  if (!entry) {
    const base = key.slice(key.lastIndexOf("/") + 1);
    // SPA fallback for extension-less paths; missing hashed files stay 404s.
    if (!base.includes(".")) {
      key = "/index.html";
      entry = ASSET_MANIFEST[key];
    }
  }
  if (!entry) {
    return new Response("404 — Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  const headers = {
    "Content-Type": entry[0],
    "Cache-Control": key.startsWith("/assets/")
      ? "public, max-age=31536000, immutable"
      : "public, max-age=0, must-revalidate",
    "X-Content-Type-Options": "nosniff",
  };
  if (key.endsWith(".html")) headers["Referrer-Policy"] = "no-referrer";
  return new Response(method === "HEAD" ? null : await assetBody(key, entry), { status: 200, headers });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return baseWorker.fetch(request, env, ctx);
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "GET, HEAD", "Content-Type": "text/plain; charset=utf-8" },
      });
    }
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      pathname = url.pathname;
    }
    return await serveAsset(pathname, request.method);
  },
};
`;

const result = await build({
  stdin: { contents: entrySource, resolveDir: ROOT, sourcefile: 'dashboard-entry.js', loader: 'js' },
  bundle: true,
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
  minify: true,
  legalComments: 'none',
  charset: 'utf8',
  write: false,
  logLevel: 'warning',
});
const bundled = result.outputFiles[0].text;
const banner =
  `/*! MICRO ARCADE v${VERSION} — single-file dashboard edition (API + static site in one Worker).\n` +
  ` *  Generated by scripts/build-dashboard-worker.mjs — do not edit by hand.\n` +
  ` *  Cloudflare dashboard → Workers & Pages → your Worker → Edit code → upload this file → Deploy.\n` +
  ` *  Optional bindings: D1 database as "DB" (leaderboard), secret "ARCADE_SECRET" (token signing).\n` +
  ` */\n`;
const output = banner + bundled;

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_FILE, output);

const gzipSize = zlib.gzipSync(output).length;
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log('MICRO ARCADE — dashboard worker built');
console.log(`  assets embedded : ${Object.keys(manifest).length} files (${kb(textBytes)} text + ${kb(binaryBytes)} binary = ${kb(totalRaw)}; packed to ${kb(packedBytes)})`);
console.log(`  output          : ${path.relative(ROOT, OUT_FILE)}`);
console.log(`  size            : ${kb(output.length)} raw · ${kb(gzipSize)} gzip`);
console.log('  upload it in Cloudflare dashboard → Worker → Edit code, then Deploy.');
