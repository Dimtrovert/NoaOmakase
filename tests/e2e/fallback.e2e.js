import { describe, expect, test } from 'vitest';
import { DESKTOP, HERO, PHONE, pixelShare, redShare, scrollInto, slowly, useVisits } from './visit.js';

const visit = useVisits();
const NIGIRI = '[data-chapter="nigiri"]';
const PIECES = '[data-chapter="pieces"]';
const ARRIVED_MS = 700; // gulir sudah sampai; jaringan masih ditahan
const isLit = (r, g, b) => Math.max(r, g, b) > 70;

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

  test('nama potongan tuna baru muncul bersama ikan 3D-nya', async () => {
    const { page, close } = await visit({ reducedMotion: 'no-preference' });
    const shown = () => page.$$eval('.cut', (cuts) => cuts.filter((cut) => getComputedStyle(cut).display !== 'none').length);
    expect(await shown()).toBe(0);
    await scrollInto(page, '#source', 1.5);
    await page.waitForSelector('[data-chapter="source"].is-live');
    expect(await shown()).toBe(3);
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

  test.each([['desktop', DESKTOP], ['ponsel', PHONE]])('%s: rumah tidak pernah kosong selagi adegannya diunduh', async (_, viewport) => {
    const { page, close } = await visit({ viewport, route: slowly('**/data/house/facade.bin', 3_000) });
    await page.route('**/img/house/*.webp', () => {}, { times: 1 }); // foto penggantinya pun belum datang
    await scrollInto(page, '#house', 0);
    await page.waitForTimeout(ARRIVED_MS);
    expect(await has(page, '#house', 'is-live')).toBe(false);
    expect(await pixelShare(page, { x: 0, y: 0, ...viewport }, isLit)).toBeGreaterThan(0.3);
    await close();
  });

  test('foto pengganti memudar begitu adegannya siap', async () => {
    const { page, close } = await visit({ route: slowly('**/data/house/facade.bin', 1_500) });
    const still = (matches) => page.waitForFunction(matches, '#house .chapter__still');
    await scrollInto(page, '#house', 0);
    await still((selector) => getComputedStyle(document.querySelector(selector)).backgroundImage.includes('facade.webp'));
    await page.waitForSelector('#house.is-live');
    expect(await page.$eval('#house .chapter__still', (node) => getComputedStyle(node).backgroundImage)).toContain('facade.webp'); // bukan versi buramnya
    await still((selector) => getComputedStyle(document.querySelector(selector)).visibility === 'hidden');
    await close();
  });

  test.each(['#pieces', '#evening'])('%s: foto pengganti tetap di tempatnya selama memudar', async (section) => {
    const { page, close } = await visit({ route: slowly('**/data/reliefs.bin', 1_500) });
    const placement = () => page.$eval(`${section} .chapter__still`, (node) => {
      const { backgroundPosition, backgroundSize, backgroundRepeat, backgroundColor } = getComputedStyle(node);
      return { backgroundPosition, backgroundSize, backgroundRepeat, backgroundColor };
    });
    await scrollInto(page, section, 0);
    await page.waitForSelector(`${section}.is-still`);
    const before = await placement();
    await page.waitForSelector(`${section}.is-live`);
    expect(await placement()).toEqual(before);
    await close();
  });

  test('bab tujuan yang belum siap tidak menahan bab lain begitu pengunjung menggulir sendiri', async () => {
    const { page, close } = await visit({ reducedMotion: 'no-preference' });
    await page.route('**/data/house/facade.bin', () => {}); // rumahnya tidak pernah selesai diunduh
    await page.$eval('.bar__links a[href="#house"]', (link) => link.click());
    await page.waitForFunction(() => document.querySelector('#house').getBoundingClientRect().top < 1);
    await page.mouse.wheel(0, await page.$eval(PIECES, (node) => node.getBoundingClientRect().top)); // kembali ke atas
    await page.waitForSelector(`${PIECES}.is-live`);
    await close();
  });

  test('tautan menu memuat bab tujuannya sejak diklik, bukan bab yang dilewati', async () => {
    const asked = [];
    const { page, close } = await visit({ reducedMotion: 'no-preference', route: (page) => page.on('request', (request) => asked.push(request.url())) });
    const soon = page.waitForRequest('**/data/house/facade.bin', { timeout: 500 });
    await page.$eval('.bar__links a[href="#house"]', (link) => link.click()); // tanpa menunggu animasi bilahnya
    await soon;
    await page.waitForSelector('#house.is-live');
    expect(asked.filter((url) => url.endsWith('/data/reliefs.bin'))).toEqual([]); // bab hidangan dan tuna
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
