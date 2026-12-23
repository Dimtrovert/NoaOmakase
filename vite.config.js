import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { fillFacts } from './src/lib/facts-text.js';

/** Alamat situs, supaya gambar pratinjau tautan muncul di WhatsApp dan Instagram. Kosongkan bila belum punya domain. */
const SITE_URL = 'https://noaomakase.com';
const INCLUDE = /<!--\s*include:\s*([\w./-]+)\s*-->/g;

/** Menyusun index.html dari potongan `<!-- include: src/sections/nigiri.html -->`. */
function htmlPartials() {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').trim();
  const expand = (html) => html.replace(INCLUDE, (_, path) => expand(read(path)));
  return {
    name: 'noa-html-partials',
    transformIndexHtml: { order: 'pre', handler: (html) => fillFacts(expand(html)) },
    handleHotUpdate({ file, server }) {
      if (/\.(html|svg)$/.test(file)) server.ws.send({ type: 'full-reload' });
    },
  };
}

/** Gambar pratinjau dan alamat kanonik wajib berupa alamat lengkap. */
function siteAddress(siteUrl) {
  const origin = siteUrl.replace(/\/+$/, '');
  return {
    name: 'noa-site-address',
    transformIndexHtml: (html) => (origin
      ? html.replace('content="./img/og.jpg"', `content="${origin}/img/og.jpg"`)
        .replace('</head>', `  <link rel="canonical" href="${origin}/">\n  <meta property="og:url" content="${origin}/">\n</head>`)
      : html),
  };
}

/** Hanya berkas milik situs ini yang boleh dimuat. Dipasang saat build saja, karena mode dev memakai skrip sisipan Vite. */
const CONTENT_POLICY = [
  "default-src 'self'", "img-src 'self' data: blob:", "object-src 'none'", "base-uri 'self'", "form-action 'none'",
].join('; ');

function contentPolicy() {
  return {
    name: 'noa-content-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_POLICY }, injectTo: 'head-prepend' },
    ],
  };
}

export default defineConfig({
  base: './',
  plugins: [htmlPartials(), siteAddress(SITE_URL), contentPolicy()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    assetsInlineLimit: (path) => (path.endsWith('.woff2') ? false : undefined), // font sisipan ditolak CONTENT_POLICY
  },
  test: { include: ['tests/**/*.test.js'] },
});
