import { MathUtils, PerspectiveCamera, Scene } from 'three';
import { PIECES } from '../../content/pieces.js';
import { clamp, damp, smoothstep } from '../../lib/math.js';
import { loadReliefDepths } from '../relief/data.js';
import { createRelief } from '../relief/relief.js';
import { createInkBackdrop, createKanjiTexture } from '../shared/ink-backdrop.js';

const { degToRad } = MathUtils;
const CAMERA_Z = 10;
const FOV = 28;
const VIEW_HEIGHT = 2 * CAMERA_Z * Math.tan(degToRad(FOV / 2));
const WHEEL_LAMBDA = 4.2;
const WIPE_SECONDS = 1.15;
const PIECE_WIDTH = 0.47; // bagian lebar layar
const MAX_YAW = 0.6; // radian; lebih jauh dari ini sisi yang tidak terfoto mulai terlihat
const RIGHT_REACH = 1.2; // tetangga di kanan digeser keluar layar, karena di sana ada teks

/** Putaran yang makin berat mendekati batasnya, bukan berhenti mendadak. */
const soften = (angle) => MAX_YAW * Math.tanh(angle / MAX_YAW);

/** Selisih terpendek di roda yang melingkar. */
function around(offset, count) {
  const wrapped = ((offset % count) + count) % count;
  return wrapped > count / 2 ? wrapped - count : wrapped;
}

export async function createPiecesChapter({ renderer, reducedMotion, state }) {
  const base = import.meta.env.BASE_URL;
  const depths = await loadReliefDepths(base);
  const [reliefs, kanji] = await Promise.all([
    Promise.all(PIECES.map((piece) => createRelief({ entry: depths[piece.relief], base, renderer, relief: 0.46 }))),
    Promise.all(PIECES.map((piece) => createKanjiTexture(piece.kanji))),
  ]);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = CAMERA_Z;
  const backdrop = createInkBackdrop(PIECES.map((piece, i) => ({ ...piece, kanji: kanji[i] })));
  scene.add(backdrop.mesh, ...reliefs.map((r) => r.group));

  const layout = { x: 0, y: 0, scale: 1, wide: true, radius: 1 };
  let wheel = state.index;
  let page = 0;
  let turn = 0;
  if (state.index !== 0) { backdrop.turnTo(state.index); page = state.index; backdrop.uniforms.uWipe.value = 1; }

  function resize({ aspect }) {
    const width = VIEW_HEIGHT * aspect;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    layout.wide = aspect > 1.1;
    layout.x = layout.wide ? width * 0.115 : 0;
    layout.y = layout.wide ? VIEW_HEIGHT * 0.045 : VIEW_HEIGHT * 0.17;
    layout.scale = layout.wide ? Math.min(width * PIECE_WIDTH, VIEW_HEIGHT * 0.86) : width * 0.86;
    layout.radius = layout.wide ? width * 0.78 : width * 1.25;
    backdrop.uniforms.uAspect.value = aspect;
    backdrop.uniforms.uCenter.value.set(0.5 + layout.x / width, 0.5 + layout.y / VIEW_HEIGHT);
  }

  function placePiece(relief, i, time, pointer) {
    const offset = around(i - wheel, PIECES.length);
    const far = Math.abs(offset);
    relief.group.visible = far < 1.45;
    if (!relief.group.visible) return;
    const angle = offset * 0.92;
    const calm = reducedMotion ? 0 : 1;
    relief.group.position.set(
      layout.x + Math.sin(angle) * layout.radius * (angle > 0 ? RIGHT_REACH : 1),
      layout.y - (1 - Math.cos(angle)) * layout.radius * 0.95 + Math.sin(time * 0.8 + i) * 0.05 * calm,
      -far * 1.6,
    );
    relief.group.scale.setScalar(layout.scale * (1 - Math.min(0.42, far * 0.42)));
    relief.group.rotation.z = -angle * 0.55;
    const focus = 1 - clamp(far);
    const { surface, shadow, uniforms, shadowUniforms } = relief;
    surface.rotation.set(
      (pointer.y * 0.16 + Math.sin(time * 0.6 + 1) * 0.05 * calm) * focus,
      soften(pointer.x * 0.3 + Math.sin(time * 0.45) * 0.16 * calm + turn) * focus - offset * 0.5,
      0,
    );
    uniforms.uLight.value.set(-0.35 + pointer.x * 0.9 + Math.sin(time * 0.5) * 0.35 * calm, 0.7 - pointer.y * 0.5, 0.62);
    uniforms.uOpacity.value = smoothstep(1.4, 0.75, far);
    shadow.position.set(0.012 + surface.rotation.y * 0.05, -0.075, -0.3);
    shadowUniforms.uOpacity.value = 0.42 * uniforms.uOpacity.value;
    shadowUniforms.uColor.value.set(PIECES[i].ground).multiplyScalar(0.12);
  }

  return {
    scene,
    camera,
    resize,
    update({ time, dt, pointer }) {
      if (state.index !== page) { backdrop.turnTo(state.index); page = state.index; }
      wheel = reducedMotion ? state.index : wheel + damp(0, around(state.index - wheel, PIECES.length), WHEEL_LAMBDA, dt);
      turn = damp(turn, state.turn, 7, dt);
      const { uWipe, uTime, uDrift } = backdrop.uniforms;
      uWipe.value = reducedMotion ? 1 : Math.min(1, uWipe.value + dt / WIPE_SECONDS);
      uTime.value = time;
      uDrift.value.set(-pointer.x * 0.02 + (layout.wide ? 0.3 : 0.26), pointer.y * 0.015);
      reliefs.forEach((relief, i) => placePiece(relief, i, time, pointer));
    },
  };
}
