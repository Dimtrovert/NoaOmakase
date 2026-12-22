import { describe, expect, test } from 'vitest';
import { frameOpening } from '../src/three/evening/opening-frame.js';

/** Kartu menu pada foto pembuka, sebagai bagian lebar dan tinggi foto. */
const MENU = { left: 0.09, right: 0.62, top: 0.36, bottom: 0.63 };
const HEADER_SHARE = 0.09;

function menuOnScreen(aspect) {
  const { left, top, width, height } = frameOpening({ aspect });
  return {
    left: left + MENU.left * width, right: left + MENU.right * width, top: top + MENU.top * height, bottom: top + MENU.bottom * height,
  };
}

describe.each([1.12, 1.33, 1.6, 1.78, 2.13, 2.4])('foto pembuka di layar lebar, rasio %s', (aspect) => {
  test('menempel di kanan dan menutup seluruh tinggi layar', () => {
    const { left, top, width, height } = frameOpening({ aspect });
    expect(left + width).toBeCloseTo(1);
    expect(top).toBeLessThanOrEqual(0);
    expect(top + height).toBeGreaterThanOrEqual(1);
  });

  test('kartu menu terlihat utuh di bawah header', () => {
    const menu = menuOnScreen(aspect);
    expect(menu.right).toBeLessThanOrEqual(1);
    expect(menu.top).toBeGreaterThan(HEADER_SHARE);
    expect(menu.bottom).toBeLessThan(0.8);
  });
});

describe.each([0.45, 0.5, 0.56, 0.75, 1, 1.1])('foto pembuka di layar tegak, rasio %s', (aspect) => {
  test('memenuhi layar dari tepi kiri ke kanan', () => {
    const { left, top, width } = frameOpening({ aspect });
    expect(left).toBeLessThanOrEqual(0);
    expect(left + width).toBeGreaterThanOrEqual(1);
    expect(top).toBeLessThanOrEqual(0);
  });

  test('kartu menu terlihat utuh di antara header dan judul', () => {
    const menu = menuOnScreen(aspect);
    expect(menu.left).toBeGreaterThanOrEqual(0);
    expect(menu.right).toBeLessThanOrEqual(1);
    expect(menu.top).toBeGreaterThan(HEADER_SHARE);
    expect(menu.bottom).toBeLessThan(0.62);
  });
});
