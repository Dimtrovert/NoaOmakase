import { describe, expect, test } from 'vitest';
import { createPhotoGeometry, measurePhoto } from '../src/three/shared/photo-depth.js';

const FARTHEST = 0;
const NEAREST = 65535;
/** Foto 200×100 dengan kisi 3×3: sisi kiri paling jauh, sisi kanan paling dekat. */
const entry = { width: 200, height: 100, cols: 3, rows: 3 };
const depths = Uint16Array.from([FARTHEST, FARTHEST, NEAREST, FARTHEST, FARTHEST, NEAREST, FARTHEST, FARTHEST, NEAREST]);
const photo = measurePhoto({ entry, depths, fov: 90, near: 1, far: 4 });

describe('mengukur foto', () => {
  test('titik tengah foto berada lurus di depan kamera', () => {
    const point = photo.pointAt(100, 50);
    expect(point.x).toBeCloseTo(0);
    expect(point.y).toBeCloseTo(0);
    expect(point.z).toBeCloseTo(-4);
  });

  test('piksel terdekat memakai jarak terdekat, di sudut pandangnya sendiri', () => {
    const point = photo.pointAt(200, 0);
    expect(point.z).toBeCloseTo(-1);
    expect(point.x).toBeCloseTo(2); // setengah lebar = 2 × setengah tinggi, pada jarak 1
    expect(point.y).toBeCloseTo(1);
  });

  test('di layar tegak tingginya yang membatasi, di layar sangat lebar lebarnya', () => {
    expect(photo.coverTangent(0.5)).toBeCloseTo(1);
    expect(photo.coverTangent(4)).toBeCloseTo(0.5);
  });
});

test('lembaran foto punya bingkai tambahan di sekelilingnya', () => {
  const geometry = createPhotoGeometry(entry, photo);
  expect(geometry.attributes.position.count).toBe(5 * 5);
  geometry.computeBoundingBox();
  expect(geometry.boundingBox.min.x).toBeLessThan(-8); // melewati tepi foto pada jarak 4
  const beyond = [...geometry.attributes.beyond.array];
  expect(beyond.filter((value) => value === 0)).toHaveLength(3 * 3); // hanya titik fotonya sendiri
  expect(beyond[0]).toBe(1);
});
