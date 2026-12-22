import { describe, expect, test } from 'vitest';
import { createResolution } from '../src/three/resolution.js';

const run = (resolution, frames) => frames.map((seconds) => resolution.watch(seconds)).filter(Boolean).length;
const steady = (count, seconds) => Array.from({ length: count }, () => seconds);

describe('ketajaman menyesuaikan perangkat', () => {
  test('perangkat lancar tetap memakai ketajaman penuh', () => {
    const resolution = createResolution({ pixelRatio: 2, minPixelRatio: 1 });
    expect(run(resolution, steady(500, 1 / 60))).toBe(0);
    expect(resolution.ratio).toBe(2);
  });

  test('perangkat lambat turun bertahap dan berhenti di batas', () => {
    const resolution = createResolution({ pixelRatio: 2, minPixelRatio: 1 });
    expect(run(resolution, steady(50, 1 / 30))).toBe(1);
    expect(resolution.ratio).toBeCloseTo(1.6);
    run(resolution, steady(1000, 1 / 30));
    expect(resolution.ratio).toBe(1);
  });

  test('perangkat yang sangat lambat pun ikut diturunkan', () => {
    const resolution = createResolution({ pixelRatio: 2, minPixelRatio: 1 });
    expect(run(resolution, steady(50, 1 / 6))).toBe(1);
  });

  test('beberapa jeda sesaat pada perangkat lancar tidak menurunkan ketajaman', () => {
    const resolution = createResolution({ pixelRatio: 2, minPixelRatio: 1 });
    const frames = steady(200, 1 / 60).map((seconds, i) => (i % 12 === 0 ? 0.4 : seconds));
    expect(run(resolution, frames)).toBe(0);
  });
});
