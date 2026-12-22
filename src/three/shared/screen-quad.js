import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial } from 'three';

/** Bidang seukuran layar (satu segitiga besar). `vUv` 0–1 mengikuti area bab. */
export function createScreenQuad({ uniforms, fragmentShader, order, transparent = false }) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms,
    fragmentShader,
    transparent,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }',
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  return mesh;
}
