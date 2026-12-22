import {
  BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Vector3,
} from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EDGE_VERTEX, edgeFragment, TOP_VERTEX, topFragment } from './glass-shader.js';

/** Lempeng kaca berpola wajik khas NOA, di atas kayu hitam. Permukaan atasnya berada di y = 0. */
export const SLAB = { length: 78, front: 4.5, back: -5.4, thickness: 0.95, bevel: 0.1, woodHeight: 7 };

const REAR_COLOR = new Color('#2c2d29');

const TOP_SHADER = {
  name: 'NoaGlassTop',
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    uRoom: { value: null }, uWood: { value: null }, uTint: { value: null },
    uFocus: { value: 24 }, uBlur: { value: 0.012 }, uLight: { value: 1 }, uShade: { value: 1 },
  },
  vertexShader: TOP_VERTEX,
  fragmentShader: topFragment(SLAB.thickness),
};

/** Pita vertikal di sepanjang sisi depan: rows = [y, z] dari atas ke bawah. */
function createStrip(rows, normals) {
  const x = SLAB.length / 2;
  const position = [];
  const normal = [];
  const uv = [];
  const index = [];
  rows.slice(1).forEach((lower, i) => {
    const upper = rows[i];
    const o = position.length / 3;
    position.push(-x, ...upper, x, ...upper, -x, ...lower, x, ...lower);
    for (let k = 0; k < 4; k++) normal.push(...normals[i]);
    uv.push(0, 1, 1, 1, 0, 0, 1, 0);
    index.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  return geometry;
}

/** Kayu hitam berserat di bawah kaca, dengan bibir tipis yang menangkap cahaya. */
function createWood(uniforms) {
  const { front, thickness, woodHeight } = SLAB;
  const z = front + 0.28;
  const top = -thickness;
  const group = new Group();
  const riser = new Mesh(
    createStrip([[top, z], [top - woodHeight, z]], [[0, 0, 1]]),
    new ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 vWorld; void main(){ vWorld = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uWood; uniform float uLight; varying vec3 vWorld;
        void main(){
          float depth = (${top.toFixed(2)} - vWorld.y) / ${woodHeight.toFixed(1)};
          float fibre = texture2D(uWood, vec2(vWorld.x * .052, 1. - depth * 1.9)).r;
          float falloff = exp(-depth * 3.2);
          float side = exp(-pow(vWorld.x / 10., 2.));
          vec3 c = vec3(.0050, .0044, .0040) + vec3(.085, .076, .066) * pow(fibre, 1.8) * falloff * (.35 + .65 * side);
          gl_FragColor = vec4(c * uLight, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  const lip = new Mesh(
    createStrip([[top, front - 0.02], [top, z], [top - 0.045, z + 0.02]], [[0, 1, 0], [0, 0, 1]]),
    new ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 vWorld; void main(){ vWorld = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vWorld,1.); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uWood; uniform float uLight; varying vec3 vWorld;
        void main(){
          float speck = texture2D(uWood, vec2(vWorld.x * .11, vWorld.z)).r;
          float side = .05 + .95 * exp(-pow(vWorld.x / 10., 2.));
          gl_FragColor = vec4(vec3(.20, .195, .185) * (.55 + speck) * side * uLight, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  group.add(riser, lip);
  return group;
}

export function createGlass({ room, reflectionSize, woodTexture }) {
  const { length, front, back, bevel, thickness } = SLAB;
  const top = new Reflector(new PlaneGeometry(length, front - bevel - back), {
    shader: TOP_SHADER,
    textureWidth: reflectionSize.width,
    textureHeight: reflectionSize.height,
    multisample: reflectionSize.samples,
    clipBias: 0.001,
  });
  top.rotation.x = -Math.PI / 2;
  top.position.set(0, 0, (front - bevel + back) / 2);
  const u = top.material.uniforms;
  u.uRoom.value = room;
  u.uWood.value = woodTexture;
  u.uTint.value = new Color(0.94, 1.0, 0.95);
  const shared = { uRoom: u.uRoom, uWood: u.uWood, uTint: u.uTint, uFocus: u.uFocus, uBlur: u.uBlur, uLight: u.uLight };

  const edge = new Mesh(
    createStrip([[0, front - bevel], [-bevel, front], [-thickness, front]], [[0, Math.SQRT1_2, Math.SQRT1_2], [0, 0, 1]]),
    new ShaderMaterial({ uniforms: shared, vertexShader: EDGE_VERTEX, fragmentShader: edgeFragment(thickness) }),
  );
  // sisi belakang kaca: garis tipis yang membatasi kaca dan meja
  const rear = new Mesh(new PlaneGeometry(26, 0.06), new MeshBasicMaterial({ color: REAR_COLOR }));
  rear.rotation.x = -Math.PI / 2;
  rear.position.set(0, 0.002, back + 0.03);

  const group = new Group();
  group.add(top, edge, rear, createWood({ uWood: u.uWood, uLight: u.uLight }));
  const focusPoint = new Vector3(0, 1.2, 0);
  return {
    group,
    top,
    uniforms: u,
    setLight: (power) => { u.uLight.value = power; rear.material.color.copy(REAR_COLOR).multiplyScalar(power); },
    update: (camera) => { u.uFocus.value = camera.position.distanceTo(focusPoint); },
    reflection: top.getRenderTarget(),
  };
}
