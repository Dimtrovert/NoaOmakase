import { Group } from 'three';
import { createShapeSwitch } from '../shared/shape-switch.js';

const WIDE_FROM = 1.4; // rasio layar; sama dengan `max-aspect-ratio: 7/5` untuk foto rumah di still.css

/**
 * Ruangan dengan dua foto: yang melebar untuk layar lebar, yang tegak untuk ponsel dan jendela yang hampir persegi.
 * `photos` = { wide, tall }, masing-masing berisi `room` (untuk loadRoom), `lift` (foto diangkat, bagian tinggi layar),
 * dan boleh `opening` (jalan ke ruangan berikutnya).
 */
export async function createShapedRoom(loadRoom, photos, aspect) {
  const mesh = new Group();
  let shown = null; // { room, lift, opening }
  const fit = createShapeSwitch({
    wideFrom: WIDE_FROM,
    load: (shape) => loadRoom(photos[shape].room),
    show(room, shape) {
      mesh.clear();
      mesh.add(room.mesh);
      shown = { ...photos[shape], room };
    },
  });
  await fit(aspect);

  return {
    mesh,
    fit,
    get lift() { return shown.lift; },
    get opening() { return shown.opening; },
    get uniforms() { return shown.room.uniforms; },
    get reach() { return shown.room.reach; },
    get nearest() { return shown.room.nearest; },
    pointAt: (x, y) => shown.room.pointAt(x, y),
    coverTangent: (nextAspect) => shown.room.coverTangent(nextAspect),
  };
}
