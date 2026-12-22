import { MathUtils, PerspectiveCamera, Scene } from 'three';
import { PIECES } from '../../content/pieces.js';
import { clamp, damp, smoothstep } from '../../lib/math.js';
import { frameToCanvas } from '../overscan.js';
import { loadReliefDepths } from '../relief/data.js';
import { createRelief } from '../relief/relief.js';
import { createInkBackdrop, createKanjiTexture } from '../shared/ink-backdrop.js';
import { LEAN, NEIGHBOUR, STEP, frameWheel } from './wheel.js';

const { degToRad } = MathUtils;
const CAMERA_Z = 10;
const FOV = 28;
const VIEW_HEIGHT = 2 * CAMERA_Z * Math.tan(degToRad(FOV / 2));
const WHEEL_LAMBDA = 4.2;
const TURN_LAMBDA = 7;
const WIPE_SECONDS = 1.15;
const MAX_YAW = 0.6; // radian; lebih jauh dari ini sisi yang tidak terfoto mulai terlihat
const RIGHT_REACH = 1.2; // tetangga di kanan digeser keluar layar, karena di sana ada teks
const OUT_OF_SIGHT = 1.45; // potong yang lebih jauh dari ini di roda tidak digambar

/** Putaran yang makin berat mendekati batasnya, bukan berhenti mendadak. */
const soften = (angle) => MAX_YAW * Math.tanh(angle / MAX_YAW);

/** Selisih terpendek di roda yang melingkar. */
function around(offset, count) {
  const wrapped = ((offset % count) + count) % count;
  return wrapped > count / 2 ? wrapped - count : wrapped;
}

/** Menata potong ke-`i`; `offset` = jaraknya di roda dari potong yang sedang dilihat. */
function placePiece({ group, surface, shadow, uniforms, shadowUniforms }, i, offset, { layout, turn, time, calm, pointer }) {
  const far = Math.abs(offset);
  group.visible = far < OUT_OF_SIGHT;
  if (!group.visible) return;
  const { y, scale, drop } = layout.pieces[i];
  const angle = offset * STEP;
  const reach = layout.radius * (angle > 0 ? RIGHT_REACH : 1);
  group.position.set(
    (layout.x + Math.sin(angle) * reach) * VIEW_HEIGHT,
    (y - (1 - Math.cos(angle)) * drop) * VIEW_HEIGHT + Math.sin(time * 0.8 + i) * 0.05 * calm,
    -far * NEIGHBOUR.behind,
  );
  group.scale.setScalar(scale * VIEW_HEIGHT * (1 - Math.min(1, far) * (1 - NEIGHBOUR.size)));
  group.rotation.z = -angle * LEAN;
  const focus = 1 - clamp(far);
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

async function loadPieces(renderer) {
  const base = import.meta.env.BASE_URL;
  const depths = await loadReliefDepths(base);
  const entries = PIECES.map((piece) => depths[piece.relief]);
  const [reliefs, kanji] = await Promise.all([
    Promise.all(entries.map((entry) => createRelief({ entry, base, renderer, relief: 0.46 }))),
    Promise.all(PIECES.map((piece) => createKanjiTexture(piece.kanji))),
  ]);
  const backdrop = createInkBackdrop(PIECES.map((piece, i) => ({ ...piece, kanji: kanji[i] })));
  return { reliefs, backdrop, outlines: entries.map((entry) => entry.outline) };
}

/** `state` ditulis halaman (lihat sections/pieces.js): potong yang dipilih, putarannya, dan letak teks yang harus dihindari. */
export async function createPiecesChapter({ renderer, reducedMotion, state }) {
  const { reliefs, backdrop, outlines } = await loadPieces(renderer);
  const { uWipe, uTime, uDrift, uAspect, uCenter } = backdrop.uniforms;
  const scene = new Scene();
  scene.add(backdrop.mesh, ...reliefs.map((r) => r.group));
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = CAMERA_Z;

  const calm = reducedMotion ? 0 : 1;
  const size = { aspect: 1, height: 1, share: 1 };
  let { area } = state; // letak teks yang dipakai menghitung `layout`
  let layout = null;
  let wheel = state.index;
  let page = 0;
  let turn = 0;

  function turnPage() {
    backdrop.turnTo(state.index);
    page = state.index;
  }
  if (state.index !== page) { turnPage(); uWipe.value = 1; }

  function fit() {
    ({ area } = state);
    const { aspect, height, share } = size;
    layout = frameWheel({ aspect, textTop: area.textTop / height, listBottom: area.listBottom / height }, outlines);
    uAspect.value = aspect * share;
    uCenter.value.set(0.5 + layout.x / aspect, frameToCanvas(0.5 + layout.y, share));
  }

  return {
    scene,
    camera,
    resize(next) {
      Object.assign(size, next);
      camera.aspect = size.aspect;
      camera.updateProjectionMatrix();
      fit();
    },
    update({ time, dt, pointer }) {
      if (state.area !== area) fit();
      if (state.index !== page) turnPage();
      wheel = reducedMotion ? state.index : wheel + damp(0, around(state.index - wheel, PIECES.length), WHEEL_LAMBDA, dt);
      turn = damp(turn, state.turn, TURN_LAMBDA, dt);
      uWipe.value = reducedMotion ? 1 : Math.min(1, uWipe.value + dt / WIPE_SECONDS);
      uTime.value = time;
      uDrift.value.set(-pointer.x * 0.02 + (layout.isWide ? 0.3 : 0.26), pointer.y * 0.015);
      reliefs.forEach((relief, i) => placePiece(relief, i, around(i - wheel, PIECES.length), { layout, turn, time, calm, pointer }));
    },
  };
}
