import { describe, expect, test } from 'vitest';
import { HERO, redShare, scrollInto, slowly, useVisits } from './visit.js';

const visit = useVisits();
const NIGIRI = '[data-chapter="nigiri"]';
const PIECES = '[data-chapter="pieces"]';

const has = (page, selector, name) => page.$eval(selector, (node, key) => node.classList.contains(key), name);

// Tes di sini banyak menunggu, jadi dijalankan bersamaan; tiap tes punya jendela sendiri.
describe.concurrent('bila 3D terganggu', () => {
  test('tanpa WebGL, cerita tetap berjalan dengan foto', async () => {
    const { page, problems, close } = await visit({ before: () => { HTMLCanvasElement.prototype.getContext = () => null; } });
    expect(await page.$$eval('[data-chapter]', (nodes) => nodes.every((node) => node.classList.contains('is-still')))).toBe(true);
    await page.evaluate(() => window.scrollTo(0, document.querySelector('[data-chapter="nigiri"]').offsetHeight * 0.5));
    await page.waitForSelector('.step.is-active');
    expect(problems).toEqual([]);
    await close();
  });

  test('setelah GPU terputus semua bab memakai foto, lalu adegan kembali', async () => {
    const { page, problems, close } = await visit();
    await page.evaluate(() => {
      window.gpu = document.querySelector('[data-stage]').getContext('webgl2').getExtension('WEBGL_lose_context');
      window.gpu.loseContext();
    });
    await page.waitForSelector('[data-chapter="evening"].is-still');
    expect(await has(page, NIGIRI, 'is-still')).toBe(true);
    await page.evaluate(() => window.gpu.restoreContext());
    await page.waitForSelector(`${NIGIRI}.is-live`);
    await page.waitForTimeout(500);
    expect(await redShare(page, HERO)).toBeGreaterThan(0.2);
    expect(problems).toEqual([]);
    await close();
  });

  test('kartu menu yang sedang terbang kembali ke letak biasanya bila GPU terputus', async () => {
    const { page, close } = await visit({ reducedMotion: 'no-preference' });
    const cover = () => page.$eval('[data-paper]', (card) => getComputedStyle(card).clipPath);
    await scrollInto(page, '#evening', 1.45);
    await page.waitForSelector('#evening.is-live .is-flying');
    await page.waitForTimeout(600); // gulir halus selesai
    expect(await cover()).toContain('inset'); // sebagian masih di dalam serbet
    await page.evaluate(() => document.querySelector('[data-stage]').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await page.waitForSelector('#evening.is-still');
    expect(await cover()).toBe('none');
    await close();
  });

  test('bab yang belum siap tidak memperlihatkan sisa gambar bab sebelumnya', async () => {
    const { page, close } = await visit();
    await page.route('**/*.webp', () => {}); // jaringan berhenti: bab berikutnya tidak pernah selesai
    await page.evaluate(() => document.querySelector('[data-chapter="house"]').scrollIntoView());
    await page.waitForTimeout(500);
    expect(await redShare(page, HERO)).toBeLessThan(0.02);
    await close();
  });

  test('jaringan sangat lambat: foto dulu, lalu adegan 3D menyusul per bab', async () => {
    const { page, close } = await visit({ route: slowly('**/textures/*.webp', 11_000) });
    expect(await has(page, NIGIRI, 'is-still')).toBe(true);
    await page.waitForSelector(`${NIGIRI}.is-live`);
    expect(await has(page, NIGIRI, 'is-still')).toBe(false);
    expect(await has(page, '[data-chapter="evening"]', 'is-still')).toBe(true);
    await close();
  });

  test('bab yang gagal dimuat dicoba lagi', async () => {
    let refused = 0;
    const { page, close } = await visit({
      route: (page) => page.route('**/data/reliefs.bin', (route) => { refused += 1; return refused === 1 ? route.abort() : route.continue(); }),
    });
    await page.evaluate((selector) => document.querySelector(selector).scrollIntoView(), PIECES);
    await page.waitForSelector(`${PIECES}.is-still`);
    await page.waitForSelector(`${PIECES}.is-live`);
    expect(refused).toBe(2);
    await close();
  });
});
