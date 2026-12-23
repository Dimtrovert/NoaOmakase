import { chromium } from 'playwright-core';
import { afterAll, beforeAll, inject } from 'vitest';

export const DESKTOP = { width: 1280, height: 800 };
export const PHONE = { width: 390, height: 844 };
export const PHONE_SIDEWAYS = { width: 844, height: 390 };
/** Bagian layar desktop tempat nigiri pembuka berada. */
export const HERO = { x: DESKTOP.width * 0.45, y: DESKTOP.height * 0.3, width: DESKTOP.width * 0.45, height: DESKTOP.height * 0.45 };

/** Menahan berkas yang cocok selama `ms`, meniru jaringan lambat. */
export const slowly = (pattern, ms) => (page) => page.route(pattern, async (route) => {
  await new Promise((resolve) => { setTimeout(resolve, ms); });
  await route.continue();
});

/**
 * Membuka halaman; mencatat galat dan tautan WhatsApp tanpa benar-benar membukanya.
 * Ditunggu sampai adegan 3D pembukanya tampil; `scene: false` untuk tes yang memang melihat fotonya.
 * `before` berjalan di halaman sebelum skrip situs, `route` mengatur jaringan, `during` berjalan selagi situs masih memuat.
 */
async function visit(browser, {
  viewport = DESKTOP, locale = 'en-US', reducedMotion = 'reduce', before = () => {}, route = () => {}, during = () => {}, scene = true,
} = {}) {
  const context = await browser.newContext({ viewport, locale, reducedMotion });
  await context.addInitScript(() => {
    window.openedLinks = [];
    window.open = (url) => { window.openedLinks.push(url); return { opener: window }; };
  });
  await context.addInitScript(before);
  const page = await context.newPage();
  const problems = [];
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
  page.on('pageerror', (error) => problems.push(error.message));
  await route(page);
  await page.goto(inject('address'));
  await during(page);
  await page.waitForSelector('html.is-ready');
  if (scene) await page.waitForSelector('[data-chapter="nigiri"].is-live');
  return { page, problems, close: () => context.close() };
}

/** Satu Chrome untuk satu berkas tes. Menghasilkan fungsi `visit(pilihan)`. */
export function useVisits() {
  let browser;
  beforeAll(async () => {
    browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  });
  afterAll(() => browser?.close());
  return (options) => visit(browser, options);
}

const SAMPLES = 64; // kolom contoh warna; cukup untuk mengukur luas, tidak untuk menilai detail

/** Bagian kotak `clip` di layar yang warnanya memenuhi `matches(r, g, b)`, 0 sampai 1. */
export async function pixelShare(page, clip, matches) {
  const picture = (await page.screenshot({ clip })).toString('base64');
  const colours = await page.evaluate(async ([data, columns]) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const rows = Math.max(1, Math.round((columns * image.height) / image.width));
    const context = new OffscreenCanvas(columns, rows).getContext('2d');
    context.drawImage(image, 0, 0, columns, rows);
    return [...context.getImageData(0, 0, columns, rows).data];
  }, [picture, SAMPLES]);
  const pixels = Array.from({ length: colours.length / 4 }, (_, i) => colours.slice(i * 4, i * 4 + 3));
  return pixels.filter((pixel) => matches(...pixel)).length / pixels.length;
}

/** Bagian yang berwarna merah tuna. Membuktikan adegan 3D benar-benar tergambar. */
export const redShare = (page, clip) => pixelShare(page, clip, (r, g) => r > 110 && r > g * 2);

/** Menggulir ke `screens` layar di bawah tepi atas sebuah bagian halaman. */
export const scrollInto = (page, selector, screens) => page.evaluate(([to, y]) => {
  window.scrollTo(0, document.querySelector(to).getBoundingClientRect().top + window.scrollY + y * window.innerHeight);
}, [selector, screens]);
