// Membuat versi buram tiap foto pengganti (src/styles/blur.css), yang tampil sampai foto aslinya selesai diunduh.
// Jalankan `npm run photos:blur` setelah mengganti salah satu foto di bawah ini. Butuh Google Chrome.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const WIDTH = 32; // piksel; cukup untuk warna dan cahayanya, dan hanya beberapa ratus byte
const QUALITY = 0.5;
const PHOTOS = {
  nigiri: 'img/still-nigiri.webp',
  'nigiri-mid': 'img/still-nigiri-mid.webp',
  'nigiri-tall': 'img/still-nigiri-tall.webp',
  facade: 'img/house/facade.webp',
  lobby: 'img/house/lobby.webp',
  'lobby-tall': 'img/house/lobby-tall-md.webp',
  corridor: 'img/house/corridor.webp',
  counter: 'img/house/counter.webp',
  'counter-tall': 'img/house/counter-tall-md.webp',
  opening: 'img/photo/opening.webp',
};
const root = new URL('../', import.meta.url);

/** Berjalan di dalam Chrome. */
async function shrink([data, width, quality]) {
  const image = new Image();
  image.src = `data:image/webp;base64,${data}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height: Math.round((width * image.height) / image.width) });
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', quality);
}

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
const lines = [];
for (const [name, path] of Object.entries(PHOTOS)) {
  const photo = await readFile(new URL(`public/${path}`, root));
  lines.push(`  --blur-${name}: url(${await page.evaluate(shrink, [photo.toString('base64'), WIDTH, QUALITY])});`);
}
await browser.close();
await writeFile(new URL('src/styles/blur.css', root), `/* Dibuat oleh tools/blur-photos.mjs, jangan diubah dengan tangan. */\n:root {\n${lines.join('\n')}\n}\n`);
