import { Group } from 'three';
import { isWide } from '../../lib/layout.js';

/** Konter punya dua foto. `lift` = foto diangkat supaya mejanya tampak di atas judul, bagian tinggi layar. */
const PHOTOS = {
  wide: { name: 'counter', fov: 46, near: 1.1, far: 6.2, order: 0, shadow: 0.25, switchable: 1 },
  tall: { name: 'counter-tall', data: 'counter-tall', fov: 58, near: 0.9, far: 7, order: 0, shadow: 0.25, switchable: 1, lampsFrom: 0.48 },
};
const LIFT = { wide: 0, tall: 0.13 };

/**
 * Ruang konter yang fotonya mengikuti bentuk layar: yang melebar untuk layar lebar, yang tegak untuk ponsel.
 * Foto kedua baru dimuat saat layarnya diputar; sampai siap, foto sebelumnya tetap tampil.
 */
export async function createCounter(loadRoom, aspect) {
  const mesh = new Group();
  const loading = {};
  let shown = null; // { shape, room }
  let wanted = null;

  async function fit(nextAspect) {
    const shape = isWide(nextAspect) ? 'wide' : 'tall';
    wanted = shape;
    if (shown?.shape === shape) return;
    loading[shape] ??= loadRoom(PHOTOS[shape]);
    let room;
    try {
      room = await loading[shape];
    } catch (error) {
      loading[shape] = null; // dicoba lagi saat ukuran layar berubah lagi
      throw error;
    }
    if (shape !== wanted) return; // layarnya sudah diputar kembali
    mesh.clear();
    mesh.add(room.mesh);
    shown = { shape, room };
  }
  await fit(aspect);

  return {
    mesh,
    fit,
    get uniforms() { return shown.room.uniforms; },
    get lift() { return LIFT[shown.shape]; },
    coverTangent: (nextAspect) => shown.room.coverTangent(nextAspect),
  };
}
