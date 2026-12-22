import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { isWide } from '../../lib/layout.js';
import { lerp, mapRange, smoothstep } from '../../lib/math.js';
import { frameToCanvas } from '../overscan.js';
import { loadReliefDepths } from '../relief/data.js';
import { createRelief } from '../relief/relief.js';
import { createInkBackdrop, createKanjiTexture } from '../shared/ink-backdrop.js';
import { loadPhoto } from '../shared/photo-texture.js';
import { createMacro } from './macro.js';
import { ARRIVAL_END, MACRO_IN } from './script.js';
import { CAMERA_Z, FOV, RELIEF_DEPTH, fishShare, placeTuna, settleOf, surfacePoint } from './tuna.js';

const PAGE = { ground: '#e9dfc9', glow: '#fdf9ee', ink: 'dark' };
/** Titik pada foto tuna (dari kiri-atas, 0–1) yang ditunjuk tiap label. */
const CUT_POINTS = [[0.3, 0.38], [0.4, 0.8], [0.86, 0.54]];
const ZOOM_POINT = [0.72, 0.5];
const MACRO_PHOTOS = { wide: 'tuna-macro', tall: 'tuna-macro-tall' };

/** Foto serat daging yang terbuka menutupi potongannya. */
function openMacro({ mesh, uniforms }, beat, pointer) {
  const reveal = mapRange(beat, ...MACRO_IN, 0, 1);
  mesh.visible = reveal > 0;
  uniforms.uReveal.value = reveal;
  uniforms.uZoom.value = lerp(1.55, 1.08, smoothstep(MACRO_IN[0], ARRIVAL_END, beat));
  uniforms.uDrift.value.set(pointer.x * 0.008, -pointer.y * 0.008);
  return reveal;
}

function placeBackdrop({ uTime, uCenter, uDrift }, { aspect, share }, beat, time, pointer) {
  const wide = isWide(aspect);
  const settle = settleOf(beat);
  uTime.value = time;
  uCenter.value.set(lerp(wide ? 0.7 : 0.5, 0.5, settle), frameToCanvas(lerp(wide ? 0.48 : 0.64, 0.5, settle), share));
  uDrift.value.set((wide ? 0.42 : 0.12) - pointer.x * 0.02 - beat * 0.05, 0.06 + pointer.y * 0.015);
}

/** `placeLabels` = penata garis penunjuk di halaman, dalam piksel layar (lihat sections/source.js). */
export async function createSourceChapter({ renderer, reducedMotion, placeLabels, size: screen }) {
  const base = import.meta.env.BASE_URL;
  const loadMacro = (shape) => loadPhoto(`${base}img/photo/${MACRO_PHOTOS[shape]}.webp`, renderer);
  const [depths, macro, kanji] = await Promise.all([
    loadReliefDepths(base),
    createMacro(loadMacro, screen.aspect),
    createKanjiTexture('鮪'),
  ]);
  const tuna = await createRelief({ entry: depths.tuna, base, renderer, relief: RELIEF_DEPTH });
  tuna.uniforms.uShade.value = 0.7;
  tuna.uniforms.uShine.value = 0.4;
  const backdrop = createInkBackdrop([{ ...PAGE, kanji }]);
  const scene = new Scene();
  scene.add(backdrop.mesh, tuna.group, macro.mesh);
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = CAMERA_Z;

  const cuts = CUT_POINTS.map((point) => surfacePoint(depths.tuna, point));
  const zoomTo = surfacePoint(depths.tuna, ZOOM_POINT);
  const probe = new Vector3();
  const size = { width: 1, height: 1, aspect: 1, share: 1 };
  const calm = reducedMotion ? 0 : 1;

  function projectCuts() {
    tuna.group.updateMatrixWorld(true);
    placeLabels(cuts.map((point) => {
      probe.copy(point).applyMatrix4(tuna.surface.matrixWorld).project(camera);
      return { x: (probe.x * 0.5 + 0.5) * size.width, y: (0.5 - probe.y * 0.5) * size.height };
    }), fishShare(tuna.group.scale.y, depths.tuna) * size.height);
  }

  return {
    scene,
    camera,
    resize(next) {
      Object.assign(size, next);
      camera.aspect = size.aspect;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      // latar dan foto serat digambar seukuran kanvas, bukan seukuran bingkai adegan
      [backdrop, macro].forEach(({ uniforms }) => { uniforms.uAspect.value = size.aspect * size.share; });
      macro.uniforms.uCenter.value.y = frameToCanvas(0.5, size.share);
      macro.fit(size.aspect).catch((error) => console.error('Foto tuna untuk bentuk layar ini gagal dimuat, foto sebelumnya tetap dipakai.', error));
    },
    update({ progress, time, pointer }) {
      const beat = progress * ARRIVAL_END;
      placeTuna(tuna, zoomTo, { aspect: size.aspect, beat, time, pointer, calm });
      projectCuts();
      tuna.group.visible = openMacro(macro, beat, pointer) < 1;
      placeBackdrop(backdrop.uniforms, size, beat, time, pointer);
    },
  };
}
