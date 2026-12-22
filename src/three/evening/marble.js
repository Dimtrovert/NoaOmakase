import { Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from 'three';
import { NOISE } from '../shared/noise.js';

const SIZE = 60;

/** Konter marmer hitam NOA: serat bergelombang, kolam cahaya di sekitar hidangan, pantulan panel lampu. */
export function createMarble() {
  const uniforms = { uFocus: { value: new Vector2() }, uPool: { value: 1 }, uPower: { value: 1 } };
  const geometry = new PlaneGeometry(SIZE, SIZE);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec2 uFocus; uniform float uPool, uPower;
      varying vec3 vWorld;
      ${NOISE}
      // batu konter NOA: garis-garis bergelombang yang rapat, mirip serat kayu
      float grain(vec2 p){
        float bend = (fbm(p * vec2(.28, .5)) - .5) * 5.4 + (fbm(p * vec2(1.3, 1.) + 5.) - .5) * 1.3;
        float q = p.y * 2.3 + bend;
        return noise(vec2(q, p.x * .22)) * .5 + noise(vec2(q * 2.9 + 3., p.x * .5)) * .3 + noise(vec2(q * 7.3, p.x * 1.1)) * .2;
      }
      float panels(vec2 p){
        // panel lampu melayang di atas konter, disusun berselang-seling
        vec2 cell = vec2(3.4, 1.9);
        float row = floor(p.y / cell.y);
        vec2 q = vec2(p.x + mod(row, 2.) * 1.7, p.y) / cell;
        vec2 f = abs(fract(q) - .5) * cell;
        return smoothstep(1.7, .7, f.x) * smoothstep(.85, .1, f.y) * step(-3.5, row) * step(row, 1.5);
      }
      void main(){
        vec2 p = mat2(.9, .44, -.44, .9) * vWorld.xz;
        float g = grain(p);
        vec3 stone = mix(vec3(.004, .0035, .0035), vec3(.064, .056, .048), smoothstep(.4, .68, g));
        stone += vec3(.20, .175, .145) * smoothstep(.66, .84, g) * smoothstep(.35, .7, fbm(p * .5 + 7.));

        float away = length((vWorld.xz - uFocus) * vec2(.72, .95));
        float pool = exp(-away * away * .05 * uPool);
        vec3 c = stone * mix(.12, 1.2, pool) * uPower;

        vec3 v = normalize(vWorld - cameraPosition);
        vec3 r = reflect(v, vec3(0., 1., 0.));
        r.xz += (vec2(noise(p * 9.), noise(p * 9. + 5.)) - .5) * .018;
        float fresnel = .035 + .965 * pow(1. - max(-v.y, 0.), 5.);
        c += vec3(1., .82, .58) * panels(vWorld.xz + r.xz / r.y * 6.) * fresnel * 1.15 * uPower;

        c *= smoothstep(24., 7., length(vWorld.xz - vec2(0., 1.)));
        c += (hash(gl_FragCoord.xy) - .5) / 255.;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = -5;
  return { mesh, uniforms };
}
