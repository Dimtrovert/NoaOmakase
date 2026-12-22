import { describe, expect, test } from 'vitest';
import { useVisits } from './visit.js';

const visit = useVisits();

const nextTuesday = () => {
  const day = new Date(Date.now() + 7 * 86_400_000);
  while (day.getUTCDay() !== 2) day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
};

describe('reservasi', () => {
  test('formulir kosong menunjukkan yang kurang dan tidak membuka WhatsApp', async () => {
    const { page, close } = await visit();
    await page.click('[data-form] [type="submit"]');
    expect(await page.textContent('[data-error="name"]')).not.toBe('');
    expect(await page.textContent('[data-error="date"]')).not.toBe('');
    expect(await page.evaluate(() => document.activeElement.name)).toBe('name');
    expect(await page.evaluate(() => window.openedLinks)).toEqual([]);
    await close();
  });

  test('formulir lengkap membuka WhatsApp NOA dengan pesannya', async () => {
    const { page, close } = await visit();
    await page.fill('[name="name"]', 'Dewi');
    await page.fill('[name="date"]', nextTuesday());
    await page.click('[data-guests="1"]');
    await page.check('[name="seating"][value="private"]', { force: true });
    await page.click('[data-form] [type="submit"]');
    const [link] = await page.evaluate(() => window.openedLinks);
    const url = new URL(link);
    expect(`${url.origin}${url.pathname}`).toBe('https://wa.me/628212228883');
    expect(url.searchParams.get('text')).toContain('Name: Dewi');
    expect(url.searchParams.get('text')).toContain('Guests: 3');
    expect(url.searchParams.get('text')).toContain('Private dining');
    await close();
  });

  test('bila tab baru diblokir, tautan cadangan muncul dan hilang lagi saat isian berubah', async () => {
    const { page, close } = await visit();
    await page.evaluate(() => { window.open = () => null; });
    await page.fill('[name="name"]', 'Dewi');
    await page.fill('[name="date"]', nextTuesday());
    await page.click('[data-form] [type="submit"]');
    expect(await page.getAttribute('[data-form-link]', 'href')).toContain('Dewi');
    expect(await page.isVisible('[data-form-link]')).toBe(true);
    await page.fill('[name="name"]', 'Dewi Lestari');
    expect(await page.isVisible('[data-form-link]')).toBe(false);
    await close();
  });
});
