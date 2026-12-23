import { describe, expect, test } from 'vitest';
import { DESKTOP, PHONE, PHONE_SIDEWAYS, pixelShare, scrollInto, useVisits } from './visit.js';

const visit = useVisits();

const SCREENS = [
  [1024, 768], [1180, 820], [1280, 720], [1366, 768], [1366, 650], [1440, 900], [1920, 1080], [2560, 1440],
  [320, 568], [360, 640], [360, 800], [390, 844], [768, 1024], [844, 390],
];

/** Unsur pembuka yang terlihat, dari atas ke bawah, diapit header dan bilah bawah. */
const openingRows = (page) => page.evaluate(() => {
  const names = ['[data-bar]', '.hero__place', '.hero__title', '.hero__lead', '.hero__actions', '.hero__facts', '[data-ledge]'];
  const rows = names.map((name) => ({ name, node: document.querySelector(name) })).filter(({ node }) => node.checkVisibility())
    .map(({ name, node }) => { const { top, bottom } = node.getBoundingClientRect(); return { name, top: Math.round(top), bottom: Math.round(bottom) }; });
  return [...rows, { name: 'tepi bawah layar', top: window.innerHeight, bottom: window.innerHeight }];
});

describe('pembuka', () => {
  test.each(['en-US', 'id-ID'])('%s: teks, tombol, dan fakta tidak bertumpuk di layar mana pun', async (locale) => {
    const { page, close } = await visit({ locale });
    const clashes = [];
    for (const [width, height] of SCREENS) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction((tall) => document.querySelector('.chapter__view').offsetHeight === tall, height);
      await page.waitForTimeout(150);
      const rows = await openingRows(page);
      rows.slice(1).forEach((row, i) => {
        if (row.top < rows[i].bottom) clashes.push(`${width}×${height}: ${rows[i].name} menimpa ${row.name} sebanyak ${rows[i].bottom - row.top}px`);
      });
    }
    expect(clashes).toEqual([]);
    await close();
  });
});

describe('ponsel mendatar', () => {
  test('teks dan tombol tiap adegan muat dalam satu layar', async () => {
    const { page, close } = await visit({ viewport: PHONE_SIDEWAYS });
    const bottoms = {};
    for (const [name, chapter, share, selector] of [
      ['pembuka', '[data-chapter="nigiri"]', 0, '.hero__actions'],
      ['langkah', '[data-chapter="nigiri"]', 0.5, '.step.is-active'],
      ['potongan', '[data-chapter="pieces"]', 0, '.pieces__line'],
      ['hidangan', '[data-chapter="evening"]', 0.3, '.course.is-active'],
    ]) {
      await page.evaluate(([target, part]) => {
        const box = document.querySelector(target).getBoundingClientRect();
        window.scrollTo(0, box.top + window.scrollY + (box.height - window.innerHeight) * part);
      }, [chapter, share]);
      await page.waitForTimeout(600);
      bottoms[name] = await page.$eval(selector, (node) => Math.round(node.getBoundingClientRect().bottom));
    }
    Object.entries(bottoms).forEach(([name, bottom]) => {
      expect(bottom, name).toBeGreaterThan(0);
      expect(bottom, name).toBeLessThanOrEqual(PHONE_SIDEWAYS.height);
    });
    await close();
  });
});

test('header tetap terbaca saat kartu menu lewat di bawahnya di ponsel', async () => {
  const { page, close } = await visit({ viewport: PHONE });
  const card = page.locator('[data-paper]');
  await page.evaluate(() => {
    const evening = document.querySelector('[data-chapter="evening"]').getBoundingClientRect();
    window.scrollTo(0, evening.bottom + window.scrollY - window.innerHeight * 0.6);
  });
  await page.waitForTimeout(400);
  const { y, height } = await card.boundingBox();
  expect(y).toBeLessThan(20);
  expect(y + height).toBeGreaterThan(60);
  expect(await page.getAttribute('[data-bar]', 'data-tone')).toBe('light');
  await close();
});

test('di laptop pendek tombol nigiri dan label tuna tidak menyentuh bilah bawah', async () => {
  const { page, close } = await visit({ viewport: { width: 1366, height: 768 }, locale: 'id-ID', reducedMotion: 'no-preference' });
  const bottomAt = async (chapter, screens, selector) => {
    await scrollInto(page, chapter, screens);
    await page.waitForSelector(`${chapter}.is-live`);
    await page.waitForTimeout(1300);
    return page.$eval(selector, (node) => Math.max(...[node, ...node.querySelectorAll('*')].map((part) => part.getBoundingClientRect().bottom)));
  };
  const ledge = await page.$eval('[data-ledge]', (node) => node.getBoundingClientRect().top);
  expect(await bottomAt('[data-chapter="pieces"]', 0, '.pieces__controls')).toBeLessThan(ledge);
  expect(await bottomAt('[data-chapter="source"]', 1.65, '.cut--chutoro')).toBeLessThan(ledge);
  await close();
});

test.each([['monitor besar', { width: 2560, height: 1440 }], ['laptop', DESKTOP], ['tablet tegak', { width: 820, height: 1180 }], ['ponsel', PHONE]])('%s: nama potongan tuna berada di luar ikannya', async (_, viewport) => {
  const { page, close } = await visit({ viewport, locale: 'id-ID', reducedMotion: 'no-preference' });
  await scrollInto(page, '#source', 1.6);
  await page.waitForSelector('[data-chapter="source"].is-live');
  await page.waitForTimeout(1300);
  const labels = await page.$$eval('.cut > *', (parts) => parts.map((part) => part.getBoundingClientRect().toJSON()));
  await page.$$eval('.cut', (cuts) => cuts.forEach((cut) => { cut.style.visibility = 'hidden'; }));
  const isFish = (r, g, b) => r - g > 45 || Math.max(r, g, b) < 110;
  for (const clip of labels) expect(await pixelShare(page, clip, isFish)).toBeLessThan(0.02);
  await close();
});

test('tombol jeda film chef tidak menimpa teks', async () => {
  const { page, close } = await visit({ viewport: { width: 1180, height: 820 }, locale: 'id-ID' });
  const box = (selector) => page.locator(selector).boundingBox();
  const [button, copy] = [await box('.chef .film__toggle'), await box('.chef__copy')];
  expect(button.y + button.height).toBeLessThanOrEqual(copy.y);
  await close();
});

test('halaman tidak melompat saat gambar yang menyusul datang', async () => {
  const { page, close } = await visit();
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  for (const film of await page.$$('video[data-poster]')) {
    await film.evaluate((video) => video.scrollIntoView());
    await page.waitForFunction((video) => video.poster, film);
    await film.evaluate((video) => { const picture = new Image(); picture.src = video.poster; return picture.decode(); });
  }
  await page.waitForTimeout(200); // gambarnya sudah terpasang
  expect(await height()).toBe(before);
  await close();
});
