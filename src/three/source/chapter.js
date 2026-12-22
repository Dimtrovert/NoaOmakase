import { MathUtils, PerspectiveCamera, Scene, Vector3 } from 'three';
import { lerp, mapRange, smoothstep } from '../../lib/math.js';
import { loadReliefDepths } from '../relief/data.js';
import { createRelief } from '../relief/relief.js';
import { createInkBackdrop, createKanjiTexture } from '../shared/ink-backdrop.js';
import { loadPhoto } from '../shared/photo-texture.js';
import { createMacro } from './macro.js';
import { ARRIVAL_END, MACRO_IN } from './script.js';

const { degToRad } = MathUtils;
const CAMERA_Z = 10;
const FOV = 28;
const VIEW_HEIGHT = 2 * CAMERA_Z * Math.tan(degToRad(FOV / 2));
const RELIEF_DEPTH = 0.4;
const WIDE_FROM = 1.1;
const PAGE = { ground: '#e9dfc9', glow: '#fdf9ee', ink: 'dark' };
/** Titik pada foto tuna (dari kiri-atas, 0–1) yang ditunjuk tiap label. */
const CUT_POINTS = [[0.3, 0.38], [0.4, 0.8], [0.74, 0.46]];
const ZOOM_POINT = [0.72, 0.5];

export async function createSourceChapter({ renderer, reducedMotion, placeLabels }) {
  const base = import.meta.env.BASE_URL;
  const [depths, photo, kanji] = await Promise.all([
    loadReliefDepths(base),
    loadPhoto(`${base}img/photo/tuna-macro.webp`, renderer),
    createKanjiTexture('鮪'),
  ]);
  const entry = depths.tuna;
  const tuna = await createRelief({ entry, base, renderer, relief: RELIEF_DEPTH });
  const backdrop = createInkBackdrop([{ ...PAGE, kanji }]);
  const macro = createMacro(photo);
  const scene = new Scene();
  scene.add(backdrop.mesh, tuna.group, macro.mesh);
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = CAMERA_Z;
  tuna.uniforms.uShade.value = 0.7;
  tuna.uniforms.uShine.value = 0.4;

  /** Titik foto → titik 3D di permukaan relief. */
  function surfacePoint([u, down]) {
    const { cols, rows, width, height } = entry;
    const depth = entry.depths[Math.round(down * (rows - 1)) * cols + Math.round(u * (cols - 1))] / 65535;
    return new Vector3(u - 0.5, (0.5 - down) * (height / width), (depth - 0.5) * RELIEF_DEPTH);
  }
  const cuts = CUT_POINTS.map(surfacePoint);
  const zoomTo = surfacePoint(ZOOM_POINT);
  const probe = new Vector3();
  const size = { width: 1, height: 1, aspect: 1 };

  function placeTuna(beat, time, pointer) {
    const wide = size.aspect > WIDE_FROM;
    const span = VIEW_HEIGHT * size.aspect;
    const calm = reducedMotion ? 0 : 1;
    const settle = smoothstep(0.55, 1.45, beat);
    const zoom = smoothstep(2.35, 3.25, beat) ** 1.6;
    const small = wide ? Math.min(span * 0.52, VIEW_HEIGHT * 1.05) : span * 0.9;
    const large = wide ? Math.min(span * 0.66, VIEW_HEIGHT * 1.22) : span * 0.88;
    const scale = lerp(small, large, settle) * (1 + zoom * 5.5);
    const x = lerp(wide ? span * 0.2 : 0, 0, settle);
    const y = lerp(wide ? -VIEW_HEIGHT * 0.03 : VIEW_HEIGHT * 0.16, wide ? -VIEW_HEIGHT * 0.02 : 0, settle);
    tuna.group.scale.setScalar(scale);
    // saat mendekat, titik incar ditarik ke tengah layar
    tuna.group.position.set(x - zoomTo.x * scale * zoom, y - zoomTo.y * scale * zoom + Math.sin(time * 0.7) * 0.03 * calm, 0);
    tuna.surface.rotation.set(
      pointer.y * 0.1 * calm,
      lerp(-0.42, 0.06, settle) + (pointer.x * 0.16 + Math.sin(time * 0.4) * 0.06) * calm * (1 - zoom),
      lerp(-0.07, 0, settle),
    );
    tuna.shadow.position.set(0.01, -0.07, -0.3);
    tuna.shadowUniforms.uOpacity.value = 0.42 * (1 - zoom);
    tuna.uniforms.uLight.value.set(-0.4 + pointer.x * 0.7 + Math.sin(time * 0.45) * 0.3 * calm, 0.75, 0.55);
  }

  function projectCuts() {
    tuna.group.updateMatrixWorld(true);
    placeLabels(cuts.map((point) => {
      probe.copy(point).applyMatrix4(tuna.surface.matrixWorld).project(camera);
      return { x: (probe.x * 0.5 + 0.5) * size.width, y: (0.5 - probe.y * 0.5) * size.height };
    }));
  }

  return {
    scene,
    camera,
    resize(next) {
      Object.assign(size, next);
      camera.aspect = size.aspect;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      backdrop.uniforms.uAspect.value = size.aspect;
      macro.uniforms.uAspect.value = size.aspect;
    },
    update({ progress, time, pointer }) {
      const beat = progress * ARRIVAL_END;
      placeTuna(beat, time, pointer);
      projectCuts();
      const reveal = mapRange(beat, ...MACRO_IN, 0, 1);
      macro.mesh.visible = reveal > 0;
      macro.uniforms.uReveal.value = reveal;
      macro.uniforms.uZoom.value = lerp(1.55, 1.08, smoothstep(MACRO_IN[0], ARRIVAL_END, beat));
      macro.uniforms.uDrift.value.set(pointer.x * 0.008, -pointer.y * 0.008);
      tuna.group.visible = reveal < 1;
      const settle = smoothstep(0.55, 1.45, beat);
      const wide = size.aspect > WIDE_FROM;
      backdrop.uniforms.uTime.value = time;
      backdrop.uniforms.uCenter.value.set(lerp(wide ? 0.7 : 0.5, 0.5, settle), lerp(wide ? 0.48 : 0.64, 0.5, settle));
      backdrop.uniforms.uDrift.value.set((wide ? 0.42 : 0.12) - pointer.x * 0.02 - beat * 0.05, 0.06 + pointer.y * 0.015);
    },
  };
}
