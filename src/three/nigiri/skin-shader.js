/**
 * Tambahan kecil di atas MeshPhysicalMaterial untuk bahan makanan:
 * bayangan hasil bake, dan cahaya yang merembes di balik permukaan (nasi, daging ikan).
 */
export const FOOD_LIGHT_UNIFORMS = /* glsl */ `
  uniform vec3 uKeyDirection;
  uniform vec3 uKeyColor;
  uniform vec3 uBleed;
  uniform float uWrap;
  uniform vec3 uNeighbour;
  uniform vec3 uInnerGlow;
  uniform float uShine;
  uniform float uClear;
  uniform float uSoftness;
  uniform vec3 uClearTint;
  varying vec3 vBaked;
`;

export const FOOD_LIGHT_FRAGMENT = /* glsl */ `
  {
    float open = mix(vBaked.x, 1.0, uSoftness);
    float lit = vBaked.y;
    vec3 albedo = diffuseColor.rgb;
    // AO dengan pantulan ganda: bahan terang tidak menjadi abu-abu mati di celahnya
    vec3 a = 2.0404 * albedo - 0.3324;
    vec3 b = -4.7951 * albedo + 0.6417;
    vec3 c = 2.7552 * albedo + 0.6903;
    vec3 ao = max(vec3(open), ((open * a + b) * open + c) * open);
    reflectedLight.indirectDiffuse *= ao;
    reflectedLight.indirectSpecular *= mix(open * open, 1.0, 0.15);
    reflectedLight.directDiffuse *= lit;
    reflectedLight.directSpecular *= lit;
    #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect *= lit;
      clearcoatSpecularIndirect *= mix(open * open, 1.0, 0.1) * uShine;
    #endif
    vec3 keyView = normalize((viewMatrix * vec4(uKeyDirection, 0.0)).xyz);
    float facing = dot(normal, keyView);
    float soft = saturate((facing + uWrap) / (1.0 + uWrap)) - saturate(facing);
    reflectedLight.directDiffuse += uKeyColor * uBleed * albedo * soft * mix(open, 1.0, 0.25) * RECIPROCAL_PI;
    // cahaya yang memantul dari bahan di sebelahnya (nasi menjadi kemerahan di bawah tuna)
    float lamp = uKeyColor.r / 2.6;
    reflectedLight.indirectDiffuse += uNeighbour * albedo * vBaked.z * lamp;
    // cahaya yang tersebar di dalam bahan, mengisi celah dengan warna hangat
    reflectedLight.indirectDiffuse += uInnerGlow * albedo * mix(open, 1.0, 0.35) * lamp;
    // tepi yang tipis tampak lebih bening dan lebih dalam warnanya daripada bagian tengah
    float thin = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.2) * uClear;
    vec3 clear = mix(vec3(1.0), uClearTint, thin);
    reflectedLight.directDiffuse *= clear;
    reflectedLight.indirectDiffuse *= clear;
  }
`;

export function applyFoodLight(shader, uniforms, { vertexHead = '', vertexBaked }) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\nvarying vec3 vBaked;\n${vertexHead}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertexBaked}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${FOOD_LIGHT_UNIFORMS}`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${FOOD_LIGHT_FRAGMENT}`);
}
