import { describe, expect, test } from 'vitest';
import { quadTransform } from '../src/lib/quad.js';

const CARD = { width: 320, height: 640 };
const CORNERS_OF_CARD = [[0, 0], [320, 0], [320, 640], [0, 640]];

/** Menerapkan matrix3d(...) CSS pada satu titik, seperti yang dilakukan browser. */
function apply(transform, [x, y]) {
  const m = transform.match(/-?\d+(\.\d+)?(e-?\d+)?/g).slice(1).map(Number); // angka pertama milik kata "matrix3d"
  const w = m[3] * x + m[7] * y + m[15];
  return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w];
}

describe('memasang kartu pada empat sudut', () => {
  test.each([
    ['digeser', [[50, 20], [370, 20], [370, 660], [50, 660]]],
    ['diputar dan dikecilkan', [[100, 200], [220, 140], [340, 380], [220, 440]]],
    ['terbaring dalam perspektif', [[121, 390], [480, 200], [900, 520], [420, 860]]],
  ])('%s: setiap sudut mendarat tepat di tujuannya', (_, corners) => {
    const transform = quadTransform(CARD, corners);
    CORNERS_OF_CARD.forEach((corner, i) => {
      const [x, y] = apply(transform, corner);
      expect(x).toBeCloseTo(corners[i][0], 1);
      expect(y).toBeCloseTo(corners[i][1], 1);
    });
  });
});
