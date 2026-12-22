import { describe, expect, test } from 'vitest';
import { portalDistance } from '../src/three/house/portal.js';

const photo = { tall: 0.55, wide: 0.98 }; // setengah bukaan foto lobi (tangen)
const opening = { tall: 1.05, wide: 0.34 }; // setengah ukuran pintu, meter
const nearest = 1.15;
const laptop = { tall: 0.43, wide: 0.92 };
const phone = { tall: 0.52, wide: 0.29 };
const DISTANCES = [7, 5, 4, 3, 2.5, 2, 1.5, 1, 0.5, 0.1, 0, -0.1];

/** Bagian foto yang masih terlihat dari `apart` meter di belakang titik pemotretannya, pada titik yang paling merugikan. */
const reach = (half, apart) => (half * nearest) / (nearest + apart);

describe('lobi dilihat lewat pintu', () => {
  test.each([['laptop', laptop], ['ponsel', phone]])('%s: tepi fotonya tidak pernah terlihat di bukaan pintu', (_, view) => {
    DISTANCES.forEach((ahead) => {
      const apart = portalDistance({ ahead, opening, view, photo, nearest });
      const visible = (axis) => (ahead > 0 ? Math.min(opening[axis] / ahead, view[axis]) : view[axis]);
      expect(reach(photo.tall, apart), `tinggi, ${ahead} m`).toBeGreaterThan(visible('tall'));
      expect(reach(photo.wide, apart), `lebar, ${ahead} m`).toBeGreaterThan(visible('wide'));
    });
  });

  test('makin dekat ke pintu, lobi makin besar dan tidak pernah mundur lagi', () => {
    const apart = DISTANCES.map((ahead) => portalDistance({ ahead, opening, view: laptop, photo, nearest }));
    expect(apart).toEqual([...apart].sort((a, b) => b - a));
    expect(apart[0]).toBeGreaterThan(1); // dari halaman, lobi masih terasa di kejauhan
    expect(apart.at(-1)).toBeGreaterThanOrEqual(0);
  });
});
