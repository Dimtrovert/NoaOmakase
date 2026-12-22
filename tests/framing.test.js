import { describe, expect, test } from 'vitest';
import { FOV, frameTable } from '../src/three/evening/framing.js';

/** Letak sebuah titik konter di layar, 0 = tepi kiri, 1 = tepi kanan. */
function onScreen(x, { aspect }, { distance, shiftX }) {
  const across = 2 * Math.tan((FOV * Math.PI) / 360) * distance * aspect;
  return 0.5 + shiftX + x / across;
}
const SCREENS = [
  ['laptop 1440×900', { aspect: 1.6, cardLeft: 0.733 }],
  ['laptop 1366×768', { aspect: 1.779, cardLeft: 0.72 }],
  ['tablet 1180×820', { aspect: 1.439, cardLeft: 0.784 }],
  ['monitor 1920×1080', { aspect: 1.778, cardLeft: 0.787 }],
];

describe('bingkai konter di layar lebar', () => {
  test.each(SCREENS)('%s: satu hidangan berada di antara teks dan kartu', (_, screen) => {
    const frame = frameTable(screen, 0);
    expect(onScreen(-1.6, screen, frame)).toBeGreaterThanOrEqual(0.359);
    expect(onScreen(1.6, screen, frame)).toBeLessThanOrEqual(screen.cardLeft + 0.001);
  });

  test.each(SCREENS)('%s: meja penuh berhenti di tepi kartu', (_, screen) => {
    expect(onScreen(4.3, screen, frameTable(screen, 1))).toBeLessThanOrEqual(screen.cardLeft + 0.001);
  });
});

test('di ponsel tegak hidangan berada di tengah dan muat', () => {
  const screen = { aspect: 390 / 844, cardLeft: 0 };
  const frame = frameTable(screen, 0);
  expect(frame.shiftX).toBe(0);
  expect(onScreen(1.9, screen, frame)).toBeLessThanOrEqual(1);
});

test('di tablet tegak keranjang setinggi 4,2 satuan tidak terpotong tepi atas', () => {
  const screen = { aspect: 768 / 1024, cardLeft: 0 };
  const { distance, shiftY } = frameTable(screen, 0);
  const height = 2 * Math.tan((FOV * Math.PI) / 360) * distance;
  expect(0.5 + shiftY + 2.1 / height).toBeLessThanOrEqual(1);
});
