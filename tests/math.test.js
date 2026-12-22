import { describe, expect, test } from 'vitest';
import { clamp, damp, lerp, mapRange, smoothstep } from '../src/lib/math.js';

test('clamp dan lerp', () => {
  expect(clamp(5)).toBe(1);
  expect(clamp(-2)).toBe(0);
  expect(clamp(12, 0, 10)).toBe(10);
  expect(lerp(10, 20, 0.25)).toBe(12.5);
});

test('mapRange berhenti di ujung rentang', () => {
  expect(mapRange(5, 0, 10, 0, 100)).toBe(50);
  expect(mapRange(15, 0, 10, 0, 100)).toBe(100);
  expect(mapRange(-1, 0, 10, 20, 0)).toBe(20);
});

test('smoothstep halus di kedua ujung', () => {
  expect(smoothstep(0, 1, 0)).toBe(0);
  expect(smoothstep(0, 1, 0.5)).toBe(0.5);
  expect(smoothstep(0, 1, 2)).toBe(1);
});

describe('damp', () => {
  test('hasilnya sama walau jumlah frame berbeda', () => {
    const satuLangkah = damp(0, 1, 6, 0.1);
    let banyakLangkah = 0;
    for (let i = 0; i < 10; i++) banyakLangkah = damp(banyakLangkah, 1, 6, 0.01);
    expect(banyakLangkah).toBeCloseTo(satuLangkah, 10);
  });

  test('langsung tiba bila selisihnya sangat kecil', () => {
    expect(damp(0.99999, 1, 6, 0.016)).toBe(1);
  });
});
