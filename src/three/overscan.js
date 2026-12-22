import { Matrix4 } from 'three';

/**
 * Tinggi di bingkai adegan (0 bawah, 1 atas) menjadi tinggi di kanvas. Dipakai gambar yang digambar langsung seukuran
 * kanvas; `share` = bagian tinggi kanvas yang ditempati bingkai.
 */
export const frameToCanvas = (y, share) => 1 - (1 - y) * share;

/**
 * Setiap adegan dibingkai untuk layar ponsel selagi bilah browsernya tampak. Kalau bilah itu menyusut, bagian bawah
 * kanvas terbuka; di sini gambarnya diteruskan ke sana tanpa menggeser yang sudah terlihat.
 */
export function createOverscan() {
  const stretch = new Matrix4();
  const framed = new Matrix4();
  let share = 1;

  function apply(camera, matrix) {
    camera.projectionMatrix.copy(matrix);
    camera.projectionMatrixInverse.copy(matrix).invert();
  }

  return {
    /** `next` = bagian tinggi kanvas yang selalu terlihat, 0 sampai 1. */
    setShare(next) {
      share = next;
      stretch.set(1, 0, 0, 0, 0, share, 0, 1 - share, 0, 0, 1, 0, 0, 0, 0, 1);
    },
    render(renderer, scene, camera) {
      if (share === 1) { renderer.render(scene, camera); return; }
      framed.copy(camera.projectionMatrix);
      apply(camera, stretch.clone().multiply(framed));
      renderer.render(scene, camera);
      apply(camera, framed);
    },
  };
}
