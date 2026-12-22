import { MathUtils, Vector3 } from 'three';
import { clamp, lerp, smoothstep } from '../../lib/math.js';
import { createBrush } from './brush.js';
import { createChoreography } from './choreography.js';
import { NETA_REST_Y } from './neta.js';
import { createNigiriScene } from './scene.js';

const { degToRad } = MathUtils;
const UP = new Vector3(0, 1, 0);
const WIDE_FROM = 1.1; // rasio layar; di bawah ini teks berada di bawah gambar
const PORTRAIT_LIFT = 0.2;
const FIT_ASPECT = { wide: 1.6, tall: 1.02 }; // rasio tersempit yang masih memuat nigiri tanpa melebarkan sudut pandang
const GLOW_ABOVE = 4.5; // derajat di atas makanan
const GLOW_SIZE = 1.15;

/** Lampu panel NOA menyala satu per satu, dengan kedipan kecil. */
function lampPower(t) {
  const flicker = t < 0.55 ? 0.35 * smoothstep(0.08, 0.12, t) * (1 - smoothstep(0.16, 0.24, t)) : 0;
  return flicker + smoothstep(0.3, 1.5, t);
}

function placeCamera(camera, state, size, pointer, idle) {
  const azimuth = degToRad(state.azimuth + pointer.x * 2.6 + idle.sway);
  const elevation = degToRad(clamp(state.elevation + pointer.y * 1.6 + idle.nod, 1.5, 80));
  const flat = Math.cos(elevation) * state.distance;
  camera.position.set(
    state.lookX + Math.sin(azimuth) * flat,
    state.lookY + Math.sin(elevation) * state.distance,
    state.lookZ + Math.cos(azimuth) * flat,
  );
  camera.up.copy(UP);
  camera.lookAt(state.lookX, state.lookY, state.lookZ);
  const wide = size.aspect > WIDE_FROM;
  const widen = Math.max(1, (wide ? FIT_ASPECT.wide : FIT_ASPECT.tall) / size.aspect);
  camera.fov = 2 * MathUtils.RAD2DEG * Math.atan(Math.tan(degToRad(state.fov) / 2) * widen);
  const shiftX = wide ? state.shift : 0;
  const shiftY = wide ? 0 : PORTRAIT_LIFT;
  camera.setViewOffset(size.width, size.height, -shiftX * size.width, shiftY * size.height, size.width, size.height);
  camera.updateMatrixWorld();
}

/** `lamps.litAt` = detik lampu konter dinyalakan, null selama layar pembuka masih tampil. */
export async function createNigiriChapter({ renderer, quality, reducedMotion, lamps }) {
  const stage = await createNigiriScene(renderer, { base: import.meta.env.BASE_URL, reflectionSize: quality.reflection });
  const { camera, scene, piece, rice, neta, wasabi, glass, backdrop } = stage;
  const { state, seek } = createChoreography();
  const draped = neta.mesh.geometry.morphAttributes.position[1];
  const brush = createBrush(draped, NETA_REST_Y);
  piece.add(brush.object);

  const size = { width: 1, height: 1, aspect: 1 };
  const forward = new Vector3();
  let lastGather = -1;

  function light(time) {
    const power = lamps.litAt === null ? 0 : lampPower(reducedMotion ? 9 : time - lamps.litAt);
    stage.setPower(power);
    camera.getWorldDirection(forward);
    const heading = Math.atan2(forward.x, -forward.z) + degToRad(state.glowTurn);
    const pitch = Math.tan(degToRad(GLOW_ABOVE - state.elevation));
    backdrop.uniforms.uGlowDirection.value.set(Math.sin(heading), pitch, -Math.cos(heading)).normalize();
    backdrop.uniforms.uSpread.value = Math.tan(degToRad(camera.fov) / 2) * GLOW_SIZE;
    scene.environmentRotation.y = Math.sin(time * 0.22) * 0.16 + state.sweep * 0.9;
  }

  function shapePiece(time) {
    if (state.gather < 1 || lastGather !== 1) rice.update(state.gather, time);
    lastGather = state.gather;
    const contact = smoothstep(1.6, 0, state.lift);
    const covered = contact * smoothstep(0.25, 1, state.drape);
    neta.setDrape(clamp(state.drape));
    neta.setGlaze(state.glaze);
    neta.setSettled(covered);
    rice.setCovered(covered);
    neta.mesh.position.y = NETA_REST_Y + state.lift + lerp(0, 0.35, smoothstep(0, 1.5, state.lift) * (1 - state.drape));
    neta.mesh.rotation.set(degToRad(state.tilt), degToRad(state.spin), degToRad(state.tilt * -0.35));
    wasabi.visible = state.wasabiSize > 0 && covered < 0.98;
    const landing = smoothstep(2.6, 1.86, state.wasabi);
    wasabi.position.y = state.wasabi;
    wasabi.scale.set(1 + landing * 0.12, 1 - landing * 0.2, 1 + landing * 0.12);
    piece.scale.set(1 + state.squash * 0.022, 1 - state.squash * 0.075, 1 + state.squash * 0.03);
    brush.update(clamp(state.brush), state.brushIn);
  }

  return {
    scene,
    camera,
    reflection: glass.reflection,
    resize: (next) => Object.assign(size, next),
    update({ progress, time, pointer }) {
      seek(progress);
      const calm = reducedMotion ? 0 : 1;
      const idle = { sway: Math.sin(time * 0.31) * 0.9 * calm, nod: Math.sin(time * 0.23 + 1) * 0.35 * calm };
      placeCamera(camera, state, size, pointer, idle);
      shapePiece(time);
      light(time);
      glass.update(camera);
    },
  };
}
