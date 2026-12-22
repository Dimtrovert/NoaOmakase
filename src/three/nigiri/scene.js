import { Color, Group, NoColorSpace, PerspectiveCamera, RepeatWrapping, Scene } from 'three';
import { loadPhoto } from '../shared/photo-texture.js';
import { createBackdrop } from './backdrop.js';
import { createGlass } from './glass.js';
import { createLightRig } from './light-rig.js';
import { createNeta, NETA_REST_Y } from './neta.js';
import { loadNigiriData } from './nigiri-data.js';
import { createRice } from './rice.js';
import { createWasabi } from './wasabi.js';

const TABLE_Y = -1.6;
const KEY_TINT = new Color('#ffe2c6');
const KEY_POWER = 2.6;
const ROOM_LIGHT = 0.62;

async function loadTextures(base, renderer) {
  const load = (name, options) => loadPhoto(`${base}textures/${name}.webp`, renderer, options);
  const [albedo, normal, wood] = await Promise.all([
    load('tuna-albedo'),
    load('tuna-normal', { colorSpace: NoColorSpace }),
    load('black-wood', { colorSpace: NoColorSpace, wrapping: RepeatWrapping }),
  ]);
  return { albedo, normal, wood };
}

/** Adegan utama: satu nigiri honmaguro di atas kaca, bisa diurai dan dibentuk lagi. */
export async function createNigiriScene(renderer, { base, reflectionSize }) {
  const [data, textures] = await Promise.all([
    loadNigiriData(`${base}data/nigiri.bin`),
    loadTextures(base, renderer),
  ]);
  const rig = createLightRig(renderer);
  const scene = new Scene();
  scene.environment = rig.environment;
  scene.environmentIntensity = ROOM_LIGHT;

  const camera = new PerspectiveCamera(22, 16 / 9, 0.5, 220);
  camera.position.set(0, 4, 30);

  const backdrop = createBackdrop();
  const glass = createGlass({ room: rig.cube, reflectionSize, woodTexture: textures.wood });
  const lightUniforms = {
    uKeyDirection: { value: rig.direction },
    uKeyColor: { value: KEY_TINT.clone().multiplyScalar(KEY_POWER) },
  };
  const rice = createRice(data, lightUniforms);
  const neta = createNeta(data, textures, lightUniforms);
  const wasabi = createWasabi();
  const piece = new Group();
  piece.add(rice.group, neta.mesh, wasabi);
  neta.mesh.position.y = NETA_REST_Y;
  wasabi.position.set(0, 1.9, 0);
  wasabi.visible = false;
  backdrop.table.position.y = TABLE_Y;
  scene.add(backdrop.wall, backdrop.table, rig.key, glass.group, piece);

  /** 0 = konter gelap, 1 = semua lampu menyala. */
  function setPower(power) {
    scene.environmentIntensity = ROOM_LIGHT * power;
    rig.key.intensity = KEY_POWER * power;
    lightUniforms.uKeyColor.value.copy(KEY_TINT).multiplyScalar(KEY_POWER * power);
    backdrop.uniforms.uGlow.value = power;
    glass.setLight(power);
  }

  return { scene, camera, backdrop, glass, rice, neta, wasabi, piece, setPower };
}
