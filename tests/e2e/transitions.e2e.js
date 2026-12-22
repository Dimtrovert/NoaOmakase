import { describe, expect, test } from 'vitest';
import { PHONE, PHONE_SIDEWAYS, pixelShare, scrollInto, useVisits } from './visit.js';

const visit = useVisits();
const SETTLE_MS = 700; // gulir halus dan pergantian warna selesai
const EDGE = 3; // piksel paling tepi layar
const LAPTOP = { width: 960, height: 600 }; // rasio laptop, tetapi kecil: tes ini memotret belasan layar
/** iPhone 16 Pro: `small` = tinggi layar saat bilah Safari penuh (svh), `large` = setelah bilahnya menyusut (lvh). */
const IPHONE = { width: 402, small: 714, large: 754 };

const isLit = (r, g, b) => Math.max(r, g, b) > 70;
const isInk = (r, g, b) => Math.max(r, g, b) < 24;
const wholeScreen = ({ width, height }) => ({ x: 0, y: 0, width, height });

/** Bilah Chrome tidak menyusut, jadi satuan layar iPhone dituliskan langsung ke CSS situs. */
const withShrunkenBar = ({ small, large }) => (page) => page.route('**/*.css', async (route) => {
  const response = await route.fetch();
  const height = { svh: small, lvh: large, dvh: large };
  const body = (await response.text()).replace(/(-?[\d.]+)([sld]vh)/g, (_, count, unit) => `${(count * height[unit]) / 100}px`);
  await route.fulfill({ response, body });
});

/** Bagian layar yang terang di setiap posisi gulir, dari yang paling gelap. */
async function darkestMoment(page, viewport, chapter, positions) {
  const shares = [];
  for (const position of positions) {
    await scrollInto(page, chapter, position);
    await page.waitForTimeout(SETTLE_MS);
    shares.push(await pixelShare(page, wholeScreen(viewport), isLit));
  }
  return Math.min(...shares);
}

/** Melompat ke tiap posisi dan mengembalikan kepekatan tertinggi dari teks kedua yang ikut terlihat; 0 = teks tidak pernah bertumpuk. */
async function strongestGhost(page, chapter, texts, positions) {
  await page.evaluate((selector) => {
    window.ghost = 0;
    (function sample() {
      const [, second] = [...document.querySelectorAll(selector)].map((node) => Number(getComputedStyle(node).opacity)).sort((a, b) => b - a);
      window.ghost = Math.max(window.ghost, second);
      requestAnimationFrame(sample);
    }());
  }, texts);
  for (const position of positions) {
    await scrollInto(page, chapter, position);
    await page.waitForTimeout(SETTLE_MS);
  }
  return page.evaluate(() => window.ghost);
}

describe.concurrent('pergantian adegan', () => {
  test.each([['laptop', LAPTOP], ['ponsel', PHONE]])('%s: tidak ada layar kosong dari chef ke hidangan pertama', async (_, viewport) => {
    const { page, close } = await visit({ viewport, reducedMotion: 'no-preference' });
    await scrollInto(page, '#evening', 0.5);
    await page.waitForSelector('#evening.is-live');
    expect(await darkestMoment(page, viewport, '#evening', [0.2, 0.45, 0.7, 0.95, 1.2, 1.4, 1.6, 1.75, 1.9, 2.1])).toBeGreaterThan(0.15);
    await close();
  });

  test.each([['laptop', LAPTOP], ['ponsel', PHONE]])('%s: lampu konter sudah menyala saat lorong melebur', async (_, viewport) => {
    const { page, close } = await visit({ viewport, reducedMotion: 'no-preference' });
    await scrollInto(page, '#house', 4);
    await page.waitForSelector('#house.is-live');
    expect(await darkestMoment(page, viewport, '#house', [4.1, 4.2, 4.25, 4.3, 4.35, 4.4, 4.5])).toBeGreaterThan(0.1);
    await close();
  });

  test('saat ponsel diputar, konter memakai foto yang cocok dengan bentuk layarnya', async () => {
    const asked = [];
    const { page, problems, close } = await visit({
      viewport: PHONE, reducedMotion: 'no-preference', route: (page) => page.on('request', (request) => asked.push(request.url())),
    });
    const isAsked = (name) => asked.some((url) => url.endsWith(`/img/house/${name}.webp`));
    await scrollInto(page, '#house', 5);
    await page.waitForSelector('#house.is-live');
    expect([isAsked('counter-tall'), isAsked('counter')]).toEqual([true, false]);
    const turned = page.waitForResponse('**/img/house/counter.webp');
    await page.setViewportSize(PHONE_SIDEWAYS);
    await turned;
    await scrollInto(page, '#house', 5);
    await page.waitForTimeout(SETTLE_MS);
    expect(await pixelShare(page, wholeScreen(PHONE_SIDEWAYS), isLit)).toBeGreaterThan(0.1);
    expect(problems).toEqual([]);
    await close();
  });

  test.each([
    ['#top', '.step > :first-child', [2.4, 3.1, 4, 3.1]],
    ['#house', '.walk__stop > :first-child', [0.2, 2.1, 3.6, 2.1]],
    ['#evening', '.course > :first-child', [2.2, 3, 3.5, 3]],
  ])('%s: teks lama sudah hilang sebelum teks penggantinya muncul', async (chapter, texts, positions) => {
    const { page, close } = await visit({ viewport: LAPTOP, reducedMotion: 'no-preference' });
    expect(await strongestGhost(page, chapter, texts, positions)).toBeLessThan(0.05);
    await close();
  });

  test('latar halaman dan bilah browser mengikuti bagian yang sedang dilihat', async () => {
    const { page, close } = await visit({ viewport: PHONE });
    const colours = {};
    for (const [selector, screens] of [['#top', 0], ['#pieces', 0], ['#house', 0], ['#rooms', 0.5], ['#reserve', 0.1]]) {
      await scrollInto(page, selector, screens);
      await page.waitForTimeout(SETTLE_MS);
      colours[selector] = await page.evaluate(() => [
        getComputedStyle(document.documentElement).backgroundColor, document.querySelector('meta[name="theme-color"]').content,
      ]);
    }
    expect(colours).toEqual({
      '#top': ['rgb(11, 7, 6)', '#0b0706'],
      '#pieces': ['rgb(233, 223, 201)', '#e9dfc9'],
      '#house': ['rgb(11, 7, 6)', '#0b0706'],
      '#rooms': ['rgb(243, 236, 219)', '#f3ecdb'],
      '#reserve': ['rgb(28, 17, 11)', '#1c110b'],
    });
    await close();
  });

  test('di iPhone tidak ada celah terang di bawah gambar saat bilah Safari menyusut', async () => {
    const { page, close } = await visit({
      viewport: { width: IPHONE.width, height: IPHONE.large }, reducedMotion: 'no-preference', route: withShrunkenBar(IPHONE),
    });
    const uncovered = { x: 0, y: IPHONE.small, width: IPHONE.width, height: IPHONE.large - IPHONE.small };
    for (const [chapter, screens] of [['#top', 2.5], ['#house', 0.1], ['#house', 2.1], ['#house', 3.6], ['#house', 5], ['#evening', 1.6]]) {
      await scrollInto(page, chapter, screens);
      await page.waitForSelector(`${chapter}.is-live`);
      await page.waitForTimeout(SETTLE_MS);
      expect(await pixelShare(page, uncovered, isLit), `${chapter} ${screens}`).toBe(0);
    }
    await close();
  });

  test('di ponsel gambar melebur ke warna halaman di tepi atas dan bawah layar', async () => {
    const { page, close } = await visit({ viewport: PHONE });
    const edges = [{ x: 0, y: 0, width: PHONE.width, height: EDGE }, { x: 0, y: PHONE.height - EDGE, width: PHONE.width, height: EDGE }];
    for (const [chapter, screens] of [['#top', 0], ['#house', 0], ['#house', 3.2], ['#evening', 1.05]]) {
      await scrollInto(page, chapter, screens);
      await page.waitForSelector(`${chapter}.is-live`);
      await page.waitForTimeout(SETTLE_MS);
      for (const edge of edges) expect(await pixelShare(page, edge, isInk), `${chapter} ${screens}`).toBeGreaterThan(0.9);
    }
    await close();
  });
});
