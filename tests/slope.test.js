import { describe, expect, test } from 'vitest';
import { limitSlope } from '../src/three/relief/slope.js';

const COLS = 7;
const ROWS = 5;
const flat = (value) => Array(COLS * ROWS).fill(value);

/** Selisih terbesar antara dua titik yang bersebelahan, mendatar maupun tegak. */
function steepest(heights) {
  let worst = 0;
  heights.forEach((h, i) => {
    if (i % COLS < COLS - 1) worst = Math.max(worst, Math.abs(h - heights[i + 1]));
    if (i + COLS < heights.length) worst = Math.max(worst, Math.abs(h - heights[i + COLS]));
  });
  return worst;
}

describe('limitSlope', () => {
  test('permukaan datar tidak berubah', () => {
    expect([...limitSlope(flat(0.4), COLS, 0.1)]).toEqual(flat(0.4).map((v) => expect.closeTo(v)));
  });

  test('tebing curam menjadi lereng, puncaknya tetap', () => {
    const cliff = flat(0).map((_, i) => (i % COLS < 2 ? 1 : 0));
    const slope = limitSlope(cliff, COLS, 0.2);
    expect(steepest(slope)).toBeLessThanOrEqual(0.2 + 1e-6);
    expect(slope[0]).toBeCloseTo(1);
    expect(slope[2]).toBeCloseTo(0.8);
  });

  test('puncak di tengah melandai ke semua arah', () => {
    const middle = 2 * COLS + 3;
    const slope = limitSlope(flat(0).map((_, i) => (i === middle ? 1 : 0)), COLS, 0.3);
    [slope[middle - 1], slope[middle + 1], slope[middle - COLS], slope[middle + COLS]].forEach((h) => expect(h).toBeCloseTo(0.7));
  });

  test('tidak mengubah data aslinya', () => {
    const source = flat(0).map((_, i) => (i === 0 ? 1 : 0));
    const copy = [...source];
    limitSlope(source, COLS, 0.1);
    expect(source).toEqual(copy);
  });
});
