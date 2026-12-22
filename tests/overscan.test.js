import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { createOverscan, frameToCanvas } from '../src/three/overscan.js';

const SHARE = 0.9; // bagian layar yang tetap terlihat saat bilah browser tampak

/** Tinggi sebuah titik di kanvas saat digambar: 0 = tepi atas, 1 = tepi bawah. */
function drawnHeight(overscan, camera, point) {
  let height;
  overscan.render({ render: () => { height = 0.5 - point.clone().project(camera).y / 2; } }, null, camera);
  return height;
}

describe('gambar diteruskan ke balik bilah browser', () => {
  const camera = new PerspectiveCamera(40, 0.56, 0.1, 50);
  const edge = Math.tan((20 * Math.PI) / 180) * 5; // tepi bingkai pada jarak 5
  const top = new Vector3(0, edge, -5);
  const bottom = new Vector3(0, -edge, -5);

  test('tepi atas bingkai tetap di tepi atas kanvas', () => {
    const overscan = createOverscan();
    overscan.setShare(SHARE);
    expect(drawnHeight(overscan, camera, top)).toBeCloseTo(0);
  });

  test('tepi bawah bingkai berhenti di batas layar yang selalu terlihat', () => {
    const overscan = createOverscan();
    overscan.setShare(SHARE);
    expect(drawnHeight(overscan, camera, bottom)).toBeCloseTo(SHARE);
  });

  test('kamera kembali seperti semula setelah digambar', () => {
    const before = camera.projectionMatrix.clone();
    const overscan = createOverscan();
    overscan.setShare(SHARE);
    drawnHeight(overscan, camera, top);
    expect(camera.projectionMatrix.equals(before)).toBe(true);
  });

  test('di layar tanpa bilah browser gambarnya tidak berubah', () => {
    expect(drawnHeight(createOverscan(), camera, bottom)).toBeCloseTo(1);
  });
});

describe('tinggi di bingkai menjadi tinggi di kanvas', () => {
  test('tepi atas tetap, tepi bawah bingkai berada di atas bagian tambahannya', () => {
    expect(frameToCanvas(1, SHARE)).toBeCloseTo(1);
    expect(frameToCanvas(0, SHARE)).toBeCloseTo(1 - SHARE);
  });

  test('tanpa bilah browser tidak ada yang bergeser', () => {
    expect(frameToCanvas(0.3, 1)).toBeCloseTo(0.3);
  });
});
