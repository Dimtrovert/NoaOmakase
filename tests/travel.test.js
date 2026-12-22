import { describe, expect, test } from 'vitest';
import { createTravel, isWanted } from '../src/three/travel.js';

const SCREEN = 800;
/** Bab setinggi empat layar; `start` dalam satuan layar terhadap tepi atas layar. */
const chapterAt = (start) => ({ start: start * SCREEN, end: (start + 4) * SCREEN });

describe('createTravel', () => {
  test('mengukur kecepatan dalam layar per detik, negatif bila ke atas', () => {
    const travel = createTravel();
    travel(2, 0.1);
    expect(travel(2.5, 0.1)).toBeCloseTo(5);
    expect(travel(2.4, 0.1)).toBeCloseTo(-1);
  });

  test('diam pada frame pertama, meski halaman dibuka di tengah', () => {
    expect(createTravel()(24, 0.016)).toBe(0);
  });
});

describe('isWanted', () => {
  test('bab yang terlihat dimuat, diam maupun bergerak', () => {
    expect(isWanted(chapterAt(-2), SCREEN, 0)).toBe(true);
    expect(isWanted(chapterAt(-2), SCREEN, 2)).toBe(true);
    expect(isWanted(chapterAt(-2), SCREEN, -2)).toBe(true);
  });

  test('bab berikutnya dimuat sebelum terlihat, ke bawah maupun ke atas', () => {
    expect(isWanted(chapterAt(1.5), SCREEN, 2)).toBe(true);
    expect(isWanted(chapterAt(-5.5), SCREEN, -2)).toBe(true);
  });

  test('bab yang baru dilewati atau masih jauh tidak dimuat', () => {
    expect(isWanted(chapterAt(-4.5), SCREEN, 2)).toBe(false);
    expect(isWanted(chapterAt(3), SCREEN, 2)).toBe(false);
  });

  test('lompatan jauh lewat tautan tidak memuat bab yang sekilas terlihat', () => {
    expect(isWanted(chapterAt(-2), SCREEN, 30)).toBe(false);
    expect(isWanted(chapterAt(-2), SCREEN, -30)).toBe(false);
  });
});
