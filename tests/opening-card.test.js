import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { cardCorners, readCard } from '../src/three/evening/opening-card.js';

const DISTANCE = 2;
const SCALE = 0.001; // satuan ruang untuk satu piksel foto
/** Foto datar 1440×1797 tepat di depan kamera, supaya letak setiap pikselnya mudah dihitung. */
const pointAt = (x, y) => new Vector3((x - 720) * SCALE, (898.5 - y) * SCALE, -DISTANCE);
const RATIO = 1.5;

const camera = new PerspectiveCamera(60, 1, 0.1, 10);
const card = readCard(pointAt);
const cornersAt = (slide) => cardCorners(card, { slide, ratio: RATIO, camera });
const length = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay);
const middleOf = (corners) => corners.reduce(([x, y], corner) => [x + corner[0] / 4, y + corner[1] / 4], [0, 0]);

describe('kartu menu pada foto pembuka', () => {
  test('terbaca sebagai persegi panjang dengan perbandingan kartu di halaman', () => {
    const { corners: [topLeft, topRight, bottomRight, bottomLeft] } = cornersAt(0);
    expect(length(topLeft, bottomLeft) / length(topLeft, topRight)).toBeCloseTo(RATIO);
    expect(length(topLeft, topRight)).toBeCloseTo(length(bottomLeft, bottomRight));
    expect(length(topLeft, bottomRight)).toBeCloseTo(length(topRight, bottomLeft)); // sudutnya siku
  });

  test('sudutnya urut searah jarum jam dari kiri atas', () => {
    const { corners: [topLeft, topRight, bottomRight, bottomLeft] } = cornersAt(0);
    expect(topLeft[0]).toBeLessThan(topRight[0]);
    expect(topLeft[1]).toBeLessThan(bottomLeft[1]);
    expect(topRight[1]).toBeLessThan(bottomRight[1]);
  });

  test('sebagian tertutup serbet, dan makin terlihat saat ditarik keluar', () => {
    const resting = cornersAt(0);
    const pulled = cornersAt(1);
    expect(resting.hidden).toBeGreaterThan(0);
    expect(resting.hidden).toBeLessThan(1);
    expect(pulled.hidden).toBeLessThan(resting.hidden);
    expect(middleOf(pulled.corners)[1]).toBeLessThan(middleOf(resting.corners)[1]); // bergerak naik
  });
});
