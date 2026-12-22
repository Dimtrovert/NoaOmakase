import { Vector2 } from 'three';
import { NOISE } from '../shared/noise.js';
import { createScreenQuad } from '../shared/screen-quad.js';

/** Foto serat daging tuna yang memenuhi layar, terbuka seperti tinta yang merembes. */
export function createMacro(map) {
  const { width, height } = map.image;
  const uniforms = {
    uMap: { value: map }, uReveal: { value: 0 }, uZoom: { value: 1 }, uAspect: { value: 1 }, uPhoto: { value: width / height },
    uCenter: { value: new Vector2(0.5, 0.5) }, uDrift: { value: new Vector2() },
  };
  const mesh = createScreenQuad({
    uniforms,
    order: 20,
    transparent: true,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uReveal, uZoom, uAspect, uPhoto; uniform vec2 uCenter, uDrift;
      varying vec2 vUv;
      ${NOISE}
      void main(){
        vec2 p = (vUv - uCenter) * vec2(uAspect, 1.);
        float edge = length(p) + (fbm(p * 3.4 + 7.) - .5) * .55;
        float reach = uReveal * 2.4 - .28;
        float alpha = smoothstep(reach + .05, reach - .05, edge);
        if (alpha < .003) discard;
        vec2 cover = uAspect > uPhoto ? vec2(1., uPhoto / uAspect) : vec2(uAspect / uPhoto, 1.);
        vec3 c = texture2D(uMap, (vUv - .5) * cover / uZoom + .5 + uDrift).rgb;
        c = pow(c, vec3(1.12)) * (1. - .5 * smoothstep(.2, 1.15, length((vUv - .5) * vec2(1.1, 1.3))));
        gl_FragColor = vec4(c, alpha);
        #include <colorspace_fragment>
      }`,
  });
  return { mesh, uniforms };
}
