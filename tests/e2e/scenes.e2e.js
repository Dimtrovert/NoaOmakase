import { describe, expect, test } from 'vitest';
import { HERO, redShare, slowly, useVisits } from './visit.js';

const visit = useVisits();
const PHOTO_GONE_MS = 800; // lama foto pembuka memudar, lihat .chapter__still di still.css

describe('adegan 3D', () => {
  test('nigiri benar-benar tergambar di pembuka', async () => {
    const { page, close } = await visit();
    await page.waitForTimeout(PHOTO_GONE_MS);
    expect(await redShare(page, HERO)).toBeGreaterThan(0.2);
    await close();
  });

  test('ukurannya mengikuti layar yang berubah selagi memuat', async () => {
    const { page, close } = await visit({
      route: slowly('**/textures/*.webp', 1500),
      during: (page) => page.setViewportSize({ width: 700, height: 900 }),
    });
    const { drawn, shown } = await page.$eval('[data-stage]', (canvas) => ({
      drawn: canvas.width / canvas.height, shown: canvas.clientWidth / canvas.clientHeight,
    }));
    expect(drawn).toBeCloseTo(shown, 1);
    await close();
  });

  test('lompatan ke reservasi tidak memuat bab yang hanya dilewati', async () => {
    const { page, close } = await visit({ reducedMotion: 'no-preference' });
    await page.click('.hero__actions a[href="#reserve"]');
    await page.waitForTimeout(2500);
    expect(await page.$$eval('[data-chapter].is-live', (nodes) => nodes.map((node) => node.dataset.chapter))).toEqual(['nigiri']);
    await close();
  });

  test('lompatan ke satu bab memuat bab tujuan itu', async () => {
    const { page, close } = await visit({ reducedMotion: 'no-preference' });
    await page.click('.bar__links a[href="#evening"]');
    await page.waitForSelector('[data-chapter="evening"].is-live', { timeout: 5000 });
    await close();
  });
});
