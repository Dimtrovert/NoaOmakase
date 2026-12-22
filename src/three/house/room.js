import {
  BufferAttribute, BufferGeometry, MathUtils, Mesh, ShaderMaterial, Vector3, Vector4,
} from 'three';
import { inTurn } from '../../lib/idle.js';
import { loadPhoto } from '../shared/photo-texture.js';

const NEAR = 65535;
const NOWHERE = new Vector4(2, 2, 3, 3);
const vertexShader = /* glsl */ `
  attribute float near;
  varying vec2 vUv; varying vec3 vLocal; varying float vNear;
  void main(){
    vUv = uv; vLocal = position; vNear = near;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap, uDetail;
  uniform vec4 uHole, uDetailRect;   // xy = kiri bawah, zw = kanan atas, dalam uv foto
  uniform vec3 uTint; uniform float uContrast, uFade, uGain, uPower, uSwitchable, uShadow, uSpill;
  varying vec2 vUv; varying vec3 vLocal; varying float vNear;

  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float inside(vec2 p, vec4 r){ return step(r.x, p.x) * step(p.x, r.z) * step(r.y, p.y) * step(p.y, r.w); }

  void main(){
    if (inside(vUv, uHole) > .5) discard;
    vec3 c = texture2D(uMap, vUv).rgb;
    vec2 d = (vUv - uDetailRect.xy) / (uDetailRect.zw - uDetailRect.xy);
    vec2 edge = smoothstep(vec2(0.), vec2(.09), d) * smoothstep(vec2(0.), vec2(.09), 1. - d);
    c = mix(c, texture2D(uDetail, clamp(d, 0., 1.)).rgb, edge.x * edge.y);

    // permukaan yang tertarik di tepi benda dekat digelapkan supaya terbaca sebagai bayangan
    vec3 n = normalize(cross(dFdx(vLocal), dFdy(vLocal)));
    float facing = abs(dot(n, normalize(vLocal)));
    c *= 1. - uShadow * (1. - smoothstep(.01, .08, facing));

    // lampu ruangan menyala dari tengah ke tepi
    float reach = smoothstep(0., .3, uPower * 1.6 - abs(vUv.x - .48) * 1.35);
    float lamp = smoothstep(.62, .9, vUv.y) * smoothstep(.22, .6, max(c.r, c.g));
    float lit = mix(reach * uPower, reach, lamp);
    c *= mix(1., mix(.018, 1., lit), uSwitchable);

    c = pow(max(c, vec3(0.)), vec3(uContrast)) * uTint * uGain;
    // cahaya hangat dari dalam tumpah ke dinding di sekitar pintu
    vec2 glow = (vUv - (uHole.xy + uHole.zw) * .5) * vec2(1.35, 1.);
    c *= 1. + vec3(2.6, 1.35, .5) * uSpill * exp(-dot(glow, glow) * 34.);
    c += (hash(gl_FragCoord.xy) - .5) / 255.;
    // bagian terjauh melebur lebih dulu, yang dekat paling akhir
    float alpha = smoothstep(uFade - .16, uFade + .16, vNear + (hash(floor(vUv * 900.)) - .5) * .05);
    if (alpha < .004) discard;
    gl_FragColor = vec4(c, alpha);
    #include <colorspace_fragment>
  }`;

const SKIRT = 0.4; // tepi foto diteruskan ke luar sejauh ini agar tidak pernah terlihat ruang kosong
const clampIndex = (value, count) => Math.min(count - 1, Math.max(0, value));

function createGeometry({ cols, rows, depths, wide, tall, distance }) {
  const across = cols + 2;
  const down = rows + 2;
  const position = new Float32Array(across * down * 3);
  const uv = new Float32Array(across * down * 2);
  const nearness = new Float32Array(across * down);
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
      const depth = depths[y * cols + x];
      const z = distance(depth);
      position.set([(outU * 2 - 1) * wide * z, (outV * 2 - 1) * tall * z, -z], i * 3);
      uv.set([u, v], i * 2);
      nearness[i] = depth / NEAR;
      if (column === across - 1 || row === down - 1) continue;
      index.set([i, i + across, i + 1, i + 1, i + across, i + across + 1], cursor);
      cursor += 6;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.setAttribute('near', new BufferAttribute(nearness, 1));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

/**
 * Foto ruangan yang didorong ke tiga dimensi sepanjang garis pandang kameranya.
 * Dilihat dari titik asal, hasilnya persis foto aslinya; begitu kamera bergeser, ruangnya terasa.
 */
export async function createRoom({ entry, depths, url, renderer, fov, near, far, order, shadow }) {
  const map = await loadPhoto(url, renderer);
  const { cols, rows, width, height } = entry;
  const tall = Math.tan(MathUtils.degToRad(fov / 2));
  const wide = tall * (width / height);
  const distance = (value) => 1 / (1 / far + (value / NEAR) * (1 / near - 1 / far));

  const geometry = await inTurn(() => createGeometry({ cols, rows, depths, wide, tall, distance }));

  const uniforms = {
    uMap: { value: map }, uDetail: { value: map }, uHole: { value: NOWHERE.clone() }, uDetailRect: { value: NOWHERE.clone() },
    uTint: { value: new Vector3(1, 1, 1) }, uContrast: { value: 1 }, uFade: { value: -0.5 }, uGain: { value: 1 },
    uPower: { value: 1 }, uSwitchable: { value: 0 }, uShadow: { value: shadow }, uSpill: { value: 0 },
  };
  const mesh = new Mesh(geometry, new ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true }));
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  // tiap ruangan digambar di lapisannya sendiri, dari yang terjauh dalam cerita ke yang sekarang
  mesh.onBeforeRender = (gl) => gl.clearDepth();

  /** Titik 3D (relatif ke ruangan) untuk piksel foto. */
  function pointAt(px, py) {
    const u = px / width;
    const v = 1 - py / height;
    const x = Math.round(u * (cols - 1));
    const y = Math.round((1 - v) * (rows - 1));
    const z = distance(depths[y * cols + x]);
    return new Vector3((u * 2 - 1) * wide * z, (v * 2 - 1) * tall * z, -z);
  }
  /** Ukuran satu piksel foto pada jarak z. */
  const pixelAt = (z) => (2 * tall * z) / height;
  /** Sudut pandang vertikal agar foto memenuhi layar dengan rasio `aspect`. */
  const coverTangent = (aspect) => Math.min(tall, wide / aspect);

  return { mesh, uniforms, pointAt, pixelAt, coverTangent, entry };
}
