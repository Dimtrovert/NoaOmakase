import { describe, expect, test } from 'vitest';
import { DESKTOP, PHONE, scrollInto, useVisits } from './visit.js';

const visit = useVisits();
const SCROLL_PARTS = 16;

describe('halaman', () => {
  test.each(['no-preference', 'reduce'])('digulir sampai akhir tanpa galat (gerak: %s)', async (reducedMotion) => {
    const { page, problems, close } = await visit({ reducedMotion });
    await page.mouse.move(DESKTOP.width / 2, DESKTOP.height / 2);
    const step = await page.evaluate((parts) => document.documentElement.scrollHeight / parts, SCROLL_PARTS);
    for (let part = 0; part < SCROLL_PARTS + 2; part += 1) { // dua langkah lebih: roda mouse sedikit diperlambat oleh gulir halus
      await page.mouse.wheel(0, step);
      await page.waitForTimeout(300);
    }
    const chapters = await page.$$eval('[data-chapter]', (nodes) => nodes.map((n) => [n.dataset.chapter, n.classList.contains('is-live')]));
    expect(chapters).toEqual([['nigiri', true], ['pieces', true], ['source', true], ['house', true], ['evening', true]]);
    await page.waitForFunction(() => window.scrollY + window.innerHeight > document.documentElement.scrollHeight - 4);
    expect(problems).toEqual([]);
    await close();
  });

  test('tombol pembuka langsung bisa ditekan begitu layar tunggu mulai memudar', async () => {
    const before = () => new MutationObserver((_, observer) => {
      if (!document.documentElement.classList.contains('is-ready')) return;
      observer.disconnect();
      const box = document.querySelector('.hero__actions a').getBoundingClientRect();
      window.onTop = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2).closest('[data-loader], main').tagName;
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ['class'] });
    const { page, close } = await visit({ before });
    expect(await page.evaluate(() => window.onTop)).toBe('MAIN');
    await close();
  });

  test('tidak melebar ke samping di ponsel', async () => {
    const { page, close } = await visit({ viewport: PHONE });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE.width);
    await close();
  });

  test('hanya memuat berkas miliknya sendiri', async () => {
    const { page, close } = await visit();
    expect(await page.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content')).toContain("default-src 'self'");
    const hosts = await page.evaluate(() => performance.getEntriesByType('resource').map(({ name }) => new URL(name).host));
    expect([...new Set(hosts)].filter((host) => host !== '')).toEqual([new URL(page.url()).host]);
    await close();
  });
});

describe('bahasa', () => {
  test('mengikuti bahasa perangkat dan bisa diganti', async () => {
    const { page, close } = await visit({ locale: 'id-ID' });
    expect(await page.getAttribute('html', 'lang')).toBe('id');
    expect(await page.textContent('.hero__title')).toContain('Serahkan');
    await page.click('[data-language="en"]');
    expect(await page.getAttribute('html', 'lang')).toBe('en');
    expect(await page.textContent('.hero__title')).toContain('Leave it');
    await close();
  });
});

test('di ponsel sempit bahasa diganti lewat menu dan logo tidak mengecil', async () => {
  const { page, close } = await visit({ viewport: { width: 360, height: 800 } });
  expect((await page.locator('.bar__logo svg').boundingBox()).width).toBeGreaterThan(110);
  await page.click('[data-menu-button]');
  await page.click('.menu [data-language="id"]');
  expect(await page.getAttribute('html', 'lang')).toBe('id');
  await close();
});

test('header menepi saat teks dibaca dan kembali di bab 3D', async () => {
  const { page, close } = await visit();
  const hidden = () => page.$eval('[data-bar]', (bar) => bar.classList.contains('is-hidden'));
  const scrollTo = async (selector, screens) => {
    await scrollInto(page, selector, screens);
    await page.waitForTimeout(150);
  };
  await scrollTo('#chef', 0.25);
  await scrollTo('#chef', 0.6);
  expect(await hidden()).toBe(true);
  await scrollTo('#evening', 1.01); // adegan malam menunggu satu layar di balik bagian chef
  expect(await hidden()).toBe(false);
  await close();
});

describe('ruangan', () => {
  test('panah keyboard memindahkan tab', async () => {
    const { page, close } = await visit();
    await page.focus('#tab-counter');
    await page.keyboard.press('ArrowRight');
    expect(await page.isVisible('#room-private')).toBe(true);
    expect(await page.isVisible('#room-counter')).toBe(false);
    expect(await page.evaluate(() => document.activeElement.id)).toBe('tab-private');
    await close();
  });
});

describe('menu ponsel', () => {
  test('mengurung fokus selama terbuka dan melepasnya saat ditutup', async () => {
    const { page, close } = await visit({ viewport: PHONE });
    const locked = () => page.$eval('main', (node) => node.inert);
    await page.click('[data-menu-button]');
    expect(await locked()).toBe(true);
    await page.keyboard.press('Escape');
    expect(await locked()).toBe(false);
    expect(await page.evaluate(() => document.activeElement.hasAttribute('data-menu-button'))).toBe(true);
    await close();
  });

  test('melepas halaman bila layar melebar selagi menu terbuka', async () => {
    const { page, close } = await visit({ viewport: PHONE });
    await page.click('[data-menu-button]');
    await page.setViewportSize(DESKTOP);
    await page.waitForFunction(() => !document.querySelector('main').inert);
    expect(await page.isVisible('[data-menu]')).toBe(false);
    await close();
  });
});
