import { describe, expect, test } from 'vitest';
import { PIECES } from '../src/content/pieces.js';
import reliefs from '../src/content/reliefs.json';
import { NEIGHBOUR, STEP, frameWheel } from '../src/three/pieces/wheel.js';

/** Ukuran halaman yang terukur di Chrome: tepi atas teks keterangan dan tepi bawah daftar nama, bagian tinggi layar. */
const SCREENS = [
  ['laptop pendek 1366×650', { aspect: 1366 / 650, textTop: 0.578, listBottom: 0.79 }],
  ['ponsel mendatar 844×390', { aspect: 844 / 390, textTop: 0.574, listBottom: 0.84 }],
  ['tablet 1024×768', { aspect: 1024 / 768, textTop: 0.64, listBottom: 0.73 }],
  ['laptop 1440×900', { aspect: 1.6, textTop: 0.7, listBottom: 0.74 }],
  ['monitor 1920×903', { aspect: 1920 / 903, textTop: 0.7, listBottom: 0.77 }],
];
const HEADER = 0.12;
const outlines = PIECES.map(({ relief }) => reliefs[relief].outline);

/** Tinggi di layar, 0 = tepi atas, 1 = tepi bawah. */
const fromTop = (y) => 0.5 - y;

describe('roda nigiri di layar lebar', () => {
  test.each(SCREENS)('%s: setiap nigiri berada di antara header dan teks', (_, screen) => {
    frameWheel(screen, outlines).pieces.forEach(({ y, scale }, i) => {
      expect(fromTop(y - outlines[i].foot * scale), PIECES[i].name).toBeLessThanOrEqual(screen.textTop);
      expect(fromTop(y + outlines[i].head * scale), PIECES[i].name).toBeGreaterThanOrEqual(HEADER);
    });
  });

  test.each(SCREENS)('%s: tetangga di kiri tidak naik ke daftar nama', (_, screen) => {
    frameWheel(screen, outlines).pieces.forEach(({ y, scale, drop }, i) => {
      const middle = y - (1 - Math.cos(STEP)) * drop;
      const top = (middle + outlines[i].crown * NEIGHBOUR.size * scale) * NEIGHBOUR.nearness;
      expect(fromTop(top), PIECES[i].name).toBeGreaterThanOrEqual(screen.listBottom);
    });
  });

  test('ukurannya tetap masuk akal walau teksnya belum punya tempat', () => {
    frameWheel({ aspect: 3, textTop: 0, listBottom: 0 }, outlines).pieces.forEach(({ scale }) => expect(scale).toBeGreaterThan(0.1));
  });
});

test('di ponsel tegak semua nigiri berada di tengah, di atas teks', () => {
  const { x, pieces } = frameWheel({ aspect: 393 / 698, textTop: 0.65, listBottom: 0.62 }, outlines);
  expect(x).toBe(0);
  pieces.forEach(({ y, scale }, i) => {
    expect(scale).toBeLessThan(393 / 698);
    expect(fromTop(y - outlines[i].foot * scale), PIECES[i].name).toBeLessThan(0.56);
  });
});
