import { Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { NOISE } from '../shared/noise.js';

/** Uap tipis untuk hidangan panas. */
export function createSteam(seed) {
  const uniforms = { uTime: { value: 0 }, uOpacity: { value: 0 }, uSeed: { value: seed } };
  const mesh = new Mesh(new PlaneGeometry(0.62, 0.95), new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpacity, uSeed; varying vec2 vUv;
      ${NOISE}
      void main(){
        vec2 p = vUv;
        p.x += (fbm(vec2(p.y * 1.8 - uTime * .16, uSeed)) - .5) * .7 * p.y;
        float wisp = fbm(vec2(p.x * 4.5 + uSeed, p.y * 1.7 - uTime * .26));
        float body = smoothstep(.5, .82, wisp) * smoothstep(.5, .12, abs(p.x - .5));
        float a = body * smoothstep(0., .22, vUv.y) * smoothstep(1., .35, vUv.y);
        gl_FragColor = vec4(vec3(1., .95, .88), a * uOpacity * .34);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.position.set(0, 0.42, 0.3);
  mesh.renderOrder = 6;
  return { mesh, uniforms };
}
