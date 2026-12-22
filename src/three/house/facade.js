import { DataTexture, Group, LinearFilter, Mesh, MirroredRepeatWrapping, RedFormat, ShaderMaterial } from 'three';
import { inTurn } from '../../lib/idle.js';
import { smoothstep } from '../../lib/math.js';
import { PHOTO_HELPERS, PHOTO_VERTEX, createPhotoGeometry, measurePhoto } from '../shared/photo-depth.js';
import { loadPhoto } from '../shared/photo-texture.js';
import { splitFoliage } from './foliage.js';
import { createRoom } from './room.js';

const WALL_COLS = 97; // dinding rata ke samping, tetapi petak yang terlalu lebar membuat garis fotonya patah
const PARTED_AFTER = 0.5; // meter; sebelum kamera bergerak, dinding memakai foto aslinya utuh

/** Daun berbeda warna dari dinding di belakangnya atau jauh lebih gelap; bayangan dan garis dinding tidak ikut. */
const leafShader = /* glsl */ `
  uniform sampler2D uMap, uPlate, uMask; uniform vec3 uTint; uniform float uContrast;
  ${PHOTO_HELPERS}
  void main(){
    vec3 c = texture2D(uMap, vUv).rgb;
    vec3 leaf = sqrt(c) + .001, wall = sqrt(texture2D(uPlate, vUv).rgb) + .001;
    float hue = smoothstep(.06, .11, distance(normalize(leaf), normalize(wall)));
    float shade = 1. - smoothstep(.45, .62, length(leaf) / length(wall));
    float alpha = texture2D(uMask, vUv).r * max(hue, shade) * insidePhoto();
    if (alpha < .06) discard;
    gl_FragColor = vec4(pow(c, vec3(uContrast)) * uTint, alpha);
    #include <colorspace_fragment>
  }`;

function createMask({ cols, rows }, mask) {
  const texture = new DataTexture(mask, cols, rows, RedFormat);
  Object.assign(texture, { flipY: true, unpackAlignment: 1, minFilter: LinearFilter, magFilter: LinearFilter, needsUpdate: true });
  return texture;
}

/**
 * Rumah dilihat dari halaman, dalam dua lapisan: dinding utuh di belakang, pepohonan di depannya.
 * Saat kamera maju ke pintu, daunnya melintas dan dinding di baliknya terlihat, bukan tertarik.
 */
export async function createFacade({ entry, depths, url, renderer, order, fov, near, far, shadow }) {
  const lens = { fov, near, far, shadow };
  const plate = await loadPhoto(url.replace('.webp', '-plate.webp'), renderer, { wrapping: MirroredRepeatWrapping }); // dinding tanpa pepohonan
  const { wall, leaves, mask } = await inTurn(() => splitFoliage(entry, depths));
  const layers = { uPlate: { value: plate }, uMask: { value: createMask(entry, mask) }, uParted: { value: 0 } };
  const wallDepths = Uint16Array.from({ length: entry.rows * WALL_COLS }, (_, i) => wall[Math.floor(i / WALL_COLS)]);
  const back = await createRoom({ entry: { ...entry, cols: WALL_COLS }, depths: wallDepths, url, renderer, order, layers, ...lens });
  const geometry = await inTurn(() => createPhotoGeometry(entry, measurePhoto({ entry, depths: leaves, ...lens })));
  const { uMap, uTint, uContrast } = back.uniforms;
  const front = new Mesh(geometry, new ShaderMaterial({
    uniforms: { ...layers, uMap, uTint, uContrast }, vertexShader: PHOTO_VERTEX, fragmentShader: leafShader, transparent: true,
  }));
  front.renderOrder = order + 2; // di depan daun pintu
  front.frustumCulled = false;
  front.onBeforeRender = (gl) => gl.clearDepth();
  const mesh = new Group();
  mesh.add(back.mesh, front);
  /** `walked` = jarak yang sudah ditempuh kamera dari titik pemotretan. */
  const part = (walked) => { layers.uParted.value = smoothstep(0, PARTED_AFTER, walked); };
  return { ...back, mesh, order, part };
}
