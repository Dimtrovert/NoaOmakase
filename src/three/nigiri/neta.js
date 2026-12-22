import { BufferAttribute, Color, Mesh, MeshPhysicalMaterial, Vector2 } from 'three';
import { createNetaGeometry, RICE_TOP } from './neta-geometry.js';
import { applyFoodLight } from './skin-shader.js';

/** Posisi pusat neta ketika menyelimuti nasi. */
export const NETA_REST_Y = RICE_TOP;

/** Tiga pose: datar, setengah menekuk, menyelimuti nasi. Perpindahannya dikerjakan GPU. */
function createMorphingGeometry(netaLight) {
  const base = createNetaGeometry(0);
  const poses = [0.5, 1].map((drape) => {
    const pose = createNetaGeometry(drape);
    return { position: pose.attributes.position, normal: pose.attributes.normal };
  });
  base.morphAttributes.position = poses.map((p) => p.position);
  base.morphAttributes.normal = poses.map((p) => p.normal);
  base.setAttribute('aBaked', new BufferAttribute(netaLight, 2, true));
  return base;
}

const NOISE = /* glsl */ `
  vec2 nHash(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453) * 2. - 1.; }
  float nNoise(vec2 p){
    vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.);
    return mix(mix(dot(nHash(i), f), dot(nHash(i+vec2(1,0)), f-vec2(1,0)), u.x),
      mix(dot(nHash(i+vec2(0,1)), f-vec2(0,1)), dot(nHash(i+vec2(1,1)), f-vec2(1,1)), u.x), u.y);
  }
  // permukaan basah: gelombang lebar, serat, dan bintik halus yang hilang bila terlalu kecil di layar
  float wetHeight(vec2 p, vec3 keep){
    vec2 q = vec2(p.x + p.y * .35, p.y - p.x * .5);
    return nNoise(p * vec2(8., 5.)) * .5 + nNoise(q * vec2(30., 46.)) * .16 * keep.x
      + nNoise(q * vec2(84., 118.) + 7.) * .1 * keep.y + nNoise(q * vec2(210., 250.)) * .05 * keep.z;
  }
`;

export function createNeta(data, textures, lightUniforms) {
  const uniforms = {
    ...lightUniforms,
    uSettled: { value: 1 },
    uGlaze: { value: 1.2 },
    uWrap: { value: 0.75 },
    uBleed: { value: new Color(1.3, 0.34, 0.24) },
    uNeighbour: { value: new Color(0, 0, 0) },
    uInnerGlow: { value: new Color(0.1, 0.05, 0.06) },
    uShine: { value: 1.5 },
    uClear: { value: 0 },
    uClearTint: { value: new Color(1, 1, 1) },
    uSoftness: { value: 0 },
  };
  const material = new MeshPhysicalMaterial({
    map: textures.albedo,
    normalMap: textures.normal,
    normalScale: new Vector2(0.4, 0.4),
    roughness: 0.5,
    clearcoat: 1,
    clearcoatRoughness: 0.07,
    specularIntensity: 0.22,
  });
  material.onBeforeCompile = (shader) => {
    applyFoodLight(shader, uniforms, {
      vertexHead: 'attribute vec2 aBaked;\nuniform float uSettled;\nvarying vec2 vNeta;',
      vertexBaked: 'vBaked = vec3(mix(vec2(1.), aBaked, uSettled), 0.); vNeta = uv;',
    });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uGlaze;\nvarying vec2 vNeta;\nconst vec3 FLESH = vec3(.60, .022, .026);\n${NOISE}`)
      // daging tuna: merah yang dalam, garis lemak tetap terang
      .replace('#include <map_fragment>', '#include <map_fragment>\n        {\n          vec2 q = vec2(vNeta.x + vNeta.y * .55, vNeta.y - vNeta.x * .35);\n          float sinew = smoothstep(.34, .72, abs(nNoise(q * vec2(17., 150.))) + .25 * nNoise(q * vec2(5., 9.)));\n          diffuseColor.rgb = mix(FLESH, pow(diffuseColor.rgb, vec3(1.08, 1.3, 1.26)), .58) + vec3(.16, .11, .10) * sinew;\n        }')
      // sapuan nikiri: bagian yang sudah dikuas menjadi basah dan mengilap
      .replace('#include <roughnessmap_fragment>', `
        float glaze = 1. - smoothstep(uGlaze - .1, uGlaze + .02, vNeta.x + (nNoise(vNeta*vec2(4.,22.)))*.09);
        float roughnessFactor = mix(.62, roughness, glaze);`)
      .replace('#include <clearcoat_normal_fragment_begin>', `
        #include <clearcoat_normal_fragment_begin>
        {
          float e = .0016;
          vec3 keep = 1. - smoothstep(vec3(.25), vec3(.75), max(fwidth(vNeta.x), fwidth(vNeta.y)) * vec3(52., 130., 260.));
          float h0 = wetHeight(vNeta, keep), hx = wetHeight(vNeta+vec2(e,0.), keep), hy = wetHeight(vNeta+vec2(0.,e*1.8), keep);
          vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition);
          vec2 ux = dFdx(vNeta), uy = dFdy(vNeta);
          vec3 tx = normalize(px*uy.y - py*ux.y + 1e-9), ty = normalize(py*ux.x - px*uy.x + 1e-9);
          clearcoatNormal = normalize(clearcoatNormal + (tx*(h0-hx) + ty*(h0-hy)) * 2.3);
          vec3 toEye = normalize(vViewPosition);
          clearcoatNormal = normalize(clearcoatNormal + toEye * max(0., .16 - dot(clearcoatNormal, toEye)));
        }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.clearcoatF90 = .42;
        material.clearcoat = mix(.22, 1., glaze);
        material.clearcoatRoughness = mix(.42, material.clearcoatRoughness, glaze);`);
  };

  const geometry = createMorphingGeometry(data.netaLight);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.updateMorphTargets();

  /** drape: 0 = irisan datar, 1 = menyelimuti nasi. */
  function setDrape(drape) {
    mesh.morphTargetInfluences[0] = drape < 0.5 ? drape * 2 : 2 - drape * 2;
    mesh.morphTargetInfluences[1] = drape < 0.5 ? 0 : drape * 2 - 1;
  }
  setDrape(1);

  return {
    mesh,
    setDrape,
    setSettled: (v) => { uniforms.uSettled.value = v; },
    /** glaze: 0 = kering, 1.2 = seluruh permukaan sudah dikuas nikiri. */
    setGlaze: (v) => { uniforms.uGlaze.value = v; },
  };
}


