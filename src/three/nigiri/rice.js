import {
  Color, DataTexture, DynamicDrawUsage, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4,
  MeshPhysicalMaterial, NearestFilter, Quaternion, RGBAFormat, UnsignedByteType, Vector3,
} from 'three';
import { createGrainGeometry, GRAIN_VARIANTS } from './grain-geometry.js';
import { applyFoodLight } from './skin-shader.js';
import { createRandom } from '../../lib/random.js';

const STAGGER = 0.55;
const easeOutBack = (t) => 1 + 1.35 * (t - 1) ** 3 + 0.35 * (t - 1) ** 2;
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (v) => Math.min(1, Math.max(0, v));

function createLightTexture({ grainLight, vertexCount, grainCount }) {
  const texture = new DataTexture(grainLight, vertexCount, grainCount, RGBAFormat, UnsignedByteType);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

const GRAIN_NOISE = /* glsl */ `
  float grainNoise(vec2 p){ return sin(p.x + 1.7 * sin(p.y * .8)) * sin(p.y * 1.3 + 1.1 * sin(p.x * .6)); }
`;

function createRiceMaterial(uniforms) {
  const material = new MeshPhysicalMaterial({
    color: new Color('#f3e9d6'),
    roughness: 0.42,
    clearcoat: 0.8,
    clearcoatRoughness: 0.15,
    specularIntensity: 0.6,
  });
  material.onBeforeCompile = (shader) => {
    applyFoodLight(shader, uniforms, {
      vertexHead: `
      uniform sampler2D uLightMap;
      uniform float uCovered;
      attribute float aGrain;
      attribute float aSettled;
      varying vec3 vGrain;`,
      vertexBaked: `
      vec4 baked = texelFetch(uLightMap, ivec2(gl_VertexID, int(aGrain + .5)), 0);
      vec2 light = mix(baked.rg, baked.ba * vec2(1., .42), uCovered);
      vBaked = vec3(mix(vec2(1.), light, aSettled), max(baked.r - baked.b, 0.) * uCovered * aSettled);
      vGrain = vec3(position.xy * 9. + aGrain * 3.7, fract(sin(aGrain * 12.9898) * 43758.5453));`,
    });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vGrain;\nuniform float uCovered;\n${GRAIN_NOISE}`)
      // tiap butir sedikit berbeda: ada yang susu, ada yang bening; di bawah ikan semuanya menghangat
      .replace('#include <map_fragment>', `
        diffuseColor.rgb *= mix(vec3(.88, .80, .66), vec3(1., .97, .91), vGrain.z) * (1. + grainNoise(vGrain.xy * .6) * .1);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.93, .82, .68), uCovered);`)
      .replace('#include <clearcoat_normal_fragment_begin>', `
        #include <clearcoat_normal_fragment_begin>
        vec2 dent = vec2(grainNoise(vGrain.xy), grainNoise(vGrain.yx + 4.7)) * .16
          + vec2(grainNoise(vGrain.xy * 3.1), grainNoise(vGrain.yx * 3.3 + 1.9)) * .13;
        clearcoatNormal = normalize(clearcoatNormal + vec3(dent, 0.));`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.clearcoatF90 = .3;
        material.specularF90 = .3;`);
  };
  return material;
}

/** Titik awal tiap butir sebelum berkumpul: awan yang berputar pelan di udara. */
function scatterFor(index, random) {
  const angle = random() * Math.PI * 2;
  const radius = 3.2 + random() ** 0.7 * 7.5;
  return {
    offset: new Vector3(Math.cos(angle) * radius, 1.2 + random() * 8.5, Math.sin(angle) * radius * 0.75),
    spin: new Quaternion().setFromEuler(new Euler(random() * 6.28, random() * 6.28, random() * 6.28)),
    swirl: 1.1 + random() * 1.5,
    phase: random() * Math.PI * 2,
    delay: 0,
    index,
  };
}

export function createRice(data, lightUniforms) {
  const random = createRandom(37);
  const group = new Group();
  const uniforms = { ...lightUniforms, uLightMap: { value: createLightTexture(data) }, uCovered: { value: 1 } };
  uniforms.uWrap = { value: 0.8 };
  uniforms.uBleed = { value: new Color(0.95, 0.76, 0.56) };
  uniforms.uNeighbour = { value: new Color(3.0, 0.5, 0.32) };
  uniforms.uShine = { value: 2.6 };
  uniforms.uClear = { value: 0.9 };
  uniforms.uClearTint = { value: new Color(0.95, 0.8, 0.62) };
  uniforms.uSoftness = { value: 0.55 };
  uniforms.uInnerGlow = { value: new Color(0.31, 0.23, 0.155) };
  const material = createRiceMaterial(uniforms);

  const grains = data.grains.map((grain, index) => ({
    ...grain,
    index,
    home: new Vector3(...grain.position),
    turn: new Quaternion(...grain.quaternion),
    scatter: { ...scatterFor(index, random), delay: clamp01(index / data.grainCount * 0.75 + random() * 0.25) },
  }));

  const meshes = GRAIN_VARIANTS.map((_, variant) => {
    const members = grains.filter((g) => g.variant === variant);
    const geometry = createGrainGeometry(variant);
    geometry.setAttribute('aGrain', new InstancedBufferAttribute(new Float32Array(members.map((g) => g.index)), 1));
    const settled = new InstancedBufferAttribute(new Float32Array(members.length).fill(1), 1);
    settled.setUsage(DynamicDrawUsage);
    geometry.setAttribute('aSettled', settled);
    const mesh = new InstancedMesh(geometry, material, members.length);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, members, settled };
  });

  const position = new Vector3();
  const rotation = new Quaternion();
  const scale = new Vector3();
  const matrix = new Matrix4();
  const up = new Vector3(0, 1, 0);

  function place(grain, gather, time) {
    const { scatter, home, turn } = grain;
    const t = clamp01((gather * (1 + STAGGER) - scatter.delay * STAGGER));
    const travel = t >= 1 ? 1 : easeOutBack(easeInOut(t));
    const away = 1 - travel;
    position.copy(scatter.offset).applyAxisAngle(up, scatter.swirl * away + time * 0.05 * away);
    position.y += Math.sin(time * 0.6 + scatter.phase) * 0.25 * away;
    position.multiplyScalar(away).addScaledVector(home, travel);
    rotation.copy(scatter.spin).slerp(turn, easeInOut(t));
    matrix.compose(position, rotation, scale.setScalar(grain.scale));
    return t;
  }

  /** gather: 0 = melayang di udara, 1 = terkepal. */
  function update(gather, time) {
    for (const { mesh, members, settled } of meshes) {
      members.forEach((grain, i) => {
        const t = place(grain, gather, time);
        mesh.setMatrixAt(i, matrix);
        settled.setX(i, clamp01((t - 0.72) / 0.28));
      });
      mesh.instanceMatrix.needsUpdate = true;
      settled.needsUpdate = true;
    }
  }

  update(1, 0);
  return { group, update, setCovered: (v) => { uniforms.uCovered.value = v; } };
}
