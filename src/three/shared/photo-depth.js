import { BufferAttribute, BufferGeometry, MathUtils, Vector3 } from 'three';

export const NEAREST = 65535; // nilai kedalaman untuk titik terdekat
const SKIRT = 0.4; // lembaran foto diteruskan ke luar sejauh ini; di sana gambarnya dicerminkan lalu memudar (lihat `beyond`)
export const clampIndex = (value, count) => Math.min(count - 1, Math.max(0, value));

/**
 * Ukuran ruang di dalam sebuah foto, dilihat dari titik pemotretannya.
 * `fov` = bukaan lensa vertikal (derajat); `near` dan `far` = jarak titik terdekat dan terjauh.
 */
export function measurePhoto({ entry, depths, fov, near, far }) {
  const { cols, rows, width, height } = entry;
  const tall = Math.tan(MathUtils.degToRad(fov / 2));
  const wide = tall * (width / height);
  const nearness = (column, row) => depths[row * cols + column] / NEAREST;
  const distance = (value) => 1 / (1 / far + value * (1 / near - 1 / far));

  /** Titik 3D (relatif ke titik pemotretan) untuk piksel foto. */
  function pointAt(px, py) {
    const u = px / width;
    const v = 1 - py / height;
    const z = distance(nearness(Math.round(u * (cols - 1)), Math.round((1 - v) * (rows - 1))));
    return new Vector3((u * 2 - 1) * wide * z, (v * 2 - 1) * tall * z, -z);
  }
  /** Ukuran satu piksel foto pada jarak z. */
  const pixelAt = (z) => (2 * tall * z) / height;
  /** Sudut pandang vertikal agar foto memenuhi layar dengan rasio `aspect`. */
  const coverTangent = (aspect) => Math.min(tall, wide / aspect);
  return { tall, wide, nearness, distance, pointAt, pixelAt, coverTangent };
}

/**
 * Lembaran foto yang didorong ke tiga dimensi sepanjang garis pandang kameranya.
 * Dilihat dari titik asal, hasilnya persis foto aslinya; begitu kamera bergeser, ruangnya terasa.
 */
export function createPhotoGeometry({ cols, rows }, { tall, wide, nearness, distance }) {
  const across = cols + 2;
  const down = rows + 2;
  const position = new Float32Array(across * down * 3);
  const uv = new Float32Array(across * down * 2);
  const near = new Float32Array(across * down);
  const beyond = new Float32Array(across * down); // 0 di dalam foto, 1 di ujung luar bingkainya
  const index = new Uint32Array((across - 1) * (down - 1) * 6);
  let cursor = 0;
  for (let row = 0; row < down; row++) {
    const y = clampIndex(row - 1, rows);
    const v = 1 - y / (rows - 1);
    const outV = v + (row === 0 ? SKIRT : row === down - 1 ? -SKIRT : 0);
    for (let column = 0; column < across; column++) {
      const x = clampIndex(column - 1, cols);
      const u = x / (cols - 1);
      const outU = u + (column === 0 ? -SKIRT : column === across - 1 ? SKIRT : 0);
      const i = row * across + column;
      const z = distance(nearness(x, y));
      position.set([(outU * 2 - 1) * wide * z, (outV * 2 - 1) * tall * z, -z], i * 3);
      uv.set([outU, outV], i * 2);
      near[i] = nearness(x, y);
      beyond[i] = outU === u && outV === v ? 0 : 1;
      if (column === across - 1 || row === down - 1) continue;
      index.set([i, i + across, i + 1, i + 1, i + across, i + across + 1], cursor);
      cursor += 6;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.setAttribute('near', new BufferAttribute(near, 1));
  geometry.setAttribute('beyond', new BufferAttribute(beyond, 1));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

/** Mengunduh kisi kedalaman 16-bit. */
export async function loadDepths(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Kedalaman foto gagal dimuat (${response.status})`);
  return new Uint16Array(await response.arrayBuffer());
}

export const PHOTO_VERTEX = /* glsl */ `
  attribute float near, beyond;
  varying vec2 vUv; varying vec3 vLocal; varying float vNear, vBeyond; varying vec4 vClip;
  #ifdef SURFACE
    attribute float ground; varying float vGround; // lihat photo-surface.js
  #endif
  void main(){
    #ifdef SURFACE
      vGround = ground;
    #endif
    vUv = uv; vLocal = position; vNear = near; vBeyond = beyond;
    vClip = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    gl_Position = vClip;
  }`;

export const PHOTO_HELPERS = /* glsl */ `
  varying vec2 vUv; varying vec3 vLocal; varying float vNear, vBeyond; varying vec4 vClip;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // permukaan yang tertarik di tepi benda dekat digelapkan supaya terbaca sebagai bayangan
  float edgeShade(float strength){
    vec3 n = normalize(cross(dFdx(vLocal), dFdy(vLocal)));
    return 1. - strength * (1. - smoothstep(.01, .08, abs(dot(n, normalize(vLocal)))));
  }
  // di luar tepi foto hanya ada cerminannya, jadi gambarnya memudar ke gelap
  float insidePhoto(){ return 1. - smoothstep(0., .3, vBeyond); }
  // bagian terjauh melebur lebih dulu, yang dekat paling akhir
  float melt(float fade, float near, vec2 uv){ return smoothstep(fade - .16, fade + .16, near + (hash(floor(uv * 900.)) - .5) * .05); }`;
