import { Mesh, PerspectiveCamera } from 'three';
import { describe, expect, test } from 'vitest';
import { createPhotoGeometry, measurePhoto } from '../src/three/shared/photo-depth.js';
import { attachGround, createSurface } from '../src/three/shared/photo-surface.js';

const NEAREST = 65535;
/** Dinding jauh dengan satu benda dekat selebar sebelas petak di tengahnya, setinggi foto. */
const entry = { width: 200, height: 100, cols: 21, rows: 9 };
const depths = Uint16Array.from({ length: 21 * 9 }, (_, i) => (Math.abs((i % 21) - 10) <= 5 ? NEAREST : 0));
const photo = measurePhoto({ entry, depths, fov: 90, near: 1, far: 4 });

/** Kedalaman terjauh yang tercatat pada titik kisi foto (tanpa bingkai luarnya). */
function groundAt(col, row) {
  const { ground } = attachGround(createPhotoGeometry(entry, photo), entry, depths).attributes;
  return ground.getX((row + 1) * (entry.cols + 2) + col + 1);
}

describe('latar di belakang tepi benda', () => {
  test('titik di dekat tepi benda tahu sejauh apa latarnya, ke semua arah', () => {
    expect([groundAt(5, 1), groundAt(5, 4), groundAt(15, 7)]).toEqual([0, 0, 0]);
  });

  test('di tengah benda tidak ada latar yang perlu dicari', () => {
    expect(groundAt(10, 4)).toBe(1);
  });
});

test('letak kamera dihitung dari titik pemotretan foto, di mana pun ruangannya ditaruh', () => {
  const surface = createSurface({ map: null, ...photo, near: 1, far: 4 });
  const mesh = new Mesh();
  mesh.position.set(5, 1, -2);
  mesh.updateMatrixWorld();
  const camera = new PerspectiveCamera();
  camera.position.set(5.5, 1, -2.25);
  camera.updateMatrixWorld();
  surface.lookFrom(camera, mesh);
  expect(surface.uniforms.uEye.value.toArray()).toEqual([0.5, 0, -0.25]);
});
