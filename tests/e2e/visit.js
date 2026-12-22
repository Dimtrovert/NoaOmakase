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
 * `before` berjalan di halaman sebelum skrip situs, `route` mengatur jaringan, `during` berjalan selagi situs masih memuat.
 */
async function visit(browser, {
  viewport = DESKTOP, locale = 'en-US', reducedMotion = 'reduce', before = () => {}, route = () => {}, during = () => {},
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

/** Bagian kotak `clip` di layar yang berwarna merah tuna, 0 sampai 1. Membuktikan adegan 3D benar-benar tergambar. */
export async function redShare(page, clip) {
  const picture = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
    context.drawImage(image, 0, 0);
    const { data: pixels } = context.getImageData(0, 0, image.width, image.height);
    let red = 0;
    for (let i = 0; i < pixels.length; i += 4) red += Number(pixels[i] > 110 && pixels[i] > pixels[i + 1] * 2);
    return red / (pixels.length / 4);
  }, picture);
}
