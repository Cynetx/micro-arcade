import { defineConfig } from 'vite';

// Relative base so the same build works on Cloudflare Workers Static Assets,
// Cloudflare Pages, any static host, or inside Telegram's WebView.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 900,
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    // During `npm run dev`, proxy API calls to `npm run worker:dev` (port 8787).
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
});
