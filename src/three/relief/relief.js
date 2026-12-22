import {
  BufferAttribute, BufferGeometry, Color, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3,
} from 'three';
import { inTurn } from '../../lib/idle.js';
import { loadPhoto } from '../shared/photo-texture.js';
import { limitSlope } from './slope.js';

const NEAR = 65535;
const SHADOW_BLUR = 5.5; // tingkat mipmap pada foto seukuran `entry.width`
const MAX_SLOPE = 1.1; // lereng paling curam, sekitar 48 derajat

/** Kisi yang tiap titiknya maju sesuai kedalaman foto. Tinggi/lebar mengikuti foto, sisi terpanjang = 1. */
function createGeometry({ width, height, cols, rows, depths }, relief) {
  const longest = Math.max(width, height);
  const w = width / longest;
  const h = height / longest;
  const z = limitSlope(Float32Array.from(depths, (d) => (d / NEAR) * relief), cols, (MAX_SLOPE * w) / (cols - 1));
  const position = new Float32Array(cols * rows * 3);
  const uv = new Float32Array(cols * rows * 2);
  const index = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const u = x / (cols - 1);
      const v = 1 - y / (rows - 1);
      position.set([(u - 0.5) * w, (v - 0.5) * h, z[i] - relief / 2], i * 3);
      uv.set([u, v], i * 2);
      if (x < cols - 1 && y < rows - 1) index.push(i, i + cols, i + 1, i + 1, i + cols, i + cols + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const SURFACE = {
  vertexShader: /* glsl */ `
    varying vec2 vUv; varying vec3 vNormalW; varying vec3 vWorld;
    void main(){
      vUv = uv;
      vNormalW = normalize(mat3(modelMatrix) * normal);
      vec4 world = modelMatrix * vec4(position, 1.);
      vWorld = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  // warna foto dipertahankan apa adanya; hanya arah terang dan kilapnya yang bergerak
  fragmentShader: /* glsl */ `
    uniform sampler2D uMap; uniform vec3 uLight; uniform float uShine, uShade, uOpacity, uDim;
    varying vec2 vUv; varying vec3 vNormalW; varying vec3 vWorld;
    void main(){
      vec4 photo = texture2D(uMap, vUv);
      if (photo.a < .02) discard;
      vec3 n = normalize(vNormalW), v = normalize(cameraPosition - vWorld), l = normalize(uLight);
      float lit = dot(n, l) - l.z;
      vec3 c = photo.rgb * (1. + lit * uShade);
      float wet = smoothstep(.12, .7, dot(photo.rgb, vec3(.3, .59, .11)));
      c += vec3(1., .95, .87) * pow(max(dot(n, normalize(l + v)), 0.), 46.) * uShine * (.25 + wet);
      gl_FragColor = vec4(c * uDim, photo.a * uOpacity);
      #include <colorspace_fragment>
    }`,
};

const SHADOW = {
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  // bayangan lembut = tembus pandang foto itu sendiri, dibaca dari mipmap yang sudah kabur
  fragmentShader: /* glsl */ `
    uniform sampler2D uMap; uniform vec3 uColor; uniform float uOpacity, uBlur, uSpread;
    varying vec2 vUv;
    float at(vec2 p){ vec2 inside = step(0., p) * step(p, vec2(1.)); return textureLod(uMap, clamp(p, 0., 1.), uBlur).a * inside.x * inside.y; }
    void main(){
      vec2 p = (vUv - .5) * uSpread + .5;
      float a = 0.;
      for (int i = 0; i < 12; i++) {
        float t = float(i) * 2.39996, r = sqrt((float(i) + .5) / 12.) * .075;
        a += at(p + vec2(cos(t), sin(t)) * r);
      }
      gl_FragColor = vec4(uColor, a / 12. * uOpacity);
      #include <colorspace_fragment>
    }`,
};

/**
 * Foto asli yang diberi ketebalan 3D.
 * @returns {{group, surface, shadow, uniforms}} surface bisa diputar; shadow ditata sendiri oleh tiap bab.
 */
export async function createRelief({ entry, base, renderer, relief = 0.42 }) {
  const map = await loadPhoto(`${base}img/cut/${entry.name}.webp`, renderer);
  const geometry = await inTurn(() => createGeometry(entry, relief));
  const uniforms = {
    uMap: { value: map }, uLight: { value: new Vector3(-0.3, 0.6, 0.75) },
    uShine: { value: 0.3 }, uShade: { value: 0.55 }, uOpacity: { value: 1 }, uDim: { value: 1 },
  };
  const surface = new Mesh(geometry, new ShaderMaterial({ ...SURFACE, uniforms, transparent: true }));
  const longest = Math.max(entry.width, entry.height);
  const shadowUniforms = {
    uMap: { value: map }, uColor: { value: new Color('#000') }, uOpacity: { value: 0.4 }, uSpread: { value: 1.5 },
    uBlur: { value: SHADOW_BLUR + Math.log2(map.image.width / entry.width) }, // bayangan foto yang lebih rapat tetap sama lembutnya
  };
  const shadow = new Mesh(
    new PlaneGeometry((entry.width / longest) * 1.5, (entry.height / longest) * 1.5),
    new ShaderMaterial({ ...SHADOW, uniforms: shadowUniforms, transparent: true, depthWrite: false }),
  );
  surface.renderOrder = 2;
  shadow.renderOrder = 1;
  const group = new Group();
  group.add(shadow, surface);
  return { group, surface, shadow, uniforms, shadowUniforms, aspect: entry.width / entry.height };
}
