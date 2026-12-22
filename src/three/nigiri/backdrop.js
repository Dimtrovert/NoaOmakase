import { BufferAttribute, BufferGeometry, Color, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';

/**
 * Latar panggung tanpa sudut (seperti studio foto): satu sorot lampu lembut tepat di belakang makanan,
 * dengan samar bentuk panel lampu washi NOA. Dinding dan meja memakai rumus yang sama supaya menyatu.
 */
const GLOW_COMMON = /* glsl */ `
  uniform vec3 uGlowDirection, uInner, uOuter;
  uniform float uGlow, uSpread, uPanels;
  float softBox(vec2 q, vec2 c, vec2 h, float s){
    vec2 d = abs(q - c) - h;
    vec2 e = smoothstep(vec2(s), vec2(-s), d);
    return e.x * e.y;
  }
  vec3 glowColor(vec3 ray, float blur){
    vec3 side = normalize(cross(uGlowDirection, vec3(0.,1.,0.)));
    vec3 up = cross(side, uGlowDirection);
    float ahead = max(dot(ray, uGlowDirection), .05);
    vec2 q = vec2(dot(ray, side), dot(ray, up)) / ahead / uSpread;
    float d = length(q * vec2(.82, q.y > 0. ? 1.12 : .95));
    float halo = exp(-d*d*1.05) * .5 + exp(-d*1.5) * .16;
    float s = .16 + blur;
    float panels = softBox(q, vec2(-.62, .52), vec2(.42, .16), s) * .8
      + softBox(q, vec2(.42, .8), vec2(.46, .15), s) * .65
      + softBox(q, vec2(.3, .16), vec2(.44, .15), s)
      + softBox(q, vec2(-.86, -.08), vec2(.36, .13), s) * .5
      + softBox(q, vec2(1.32, .4), vec2(.34, .14), s) * .45;
    float light = clamp((halo * 1.25 + panels * .1 * uPanels) * uGlow, 0., 1.4);
    return uOuter + uInner * light;
  }
`;

const DITHER = /* glsl */ `
  float grain(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))) - .5; }
`;

export function createBackdrop() {
  const uniforms = {
    uGlowDirection: { value: new Vector3(0, 0.1, -1) },
    uGlow: { value: 1 },
    uPanels: { value: 1 },
    uInner: { value: new Color('#a48c72') },
    uOuter: { value: new Color('#070504') },
    uSpread: { value: 0.3 },
  };

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const wall = new Mesh(geometry, new ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vRay;
      void main(){
        vec4 view = inverse(projectionMatrix) * vec4(position.xy, 1., 1.);
        vRay = (inverse(viewMatrix) * vec4(view.xyz / view.w, 0.)).xyz;
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vRay;
      ${GLOW_COMMON}${DITHER}
      void main(){
        gl_FragColor = vec4(max(glowColor(normalize(vRay), 0.) + grain(gl_FragCoord.xy) * .004, 0.), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  wall.frustumCulled = false;
  wall.renderOrder = -10;

  // Meja gelap yang menghilang ke dalam latar.
  const table = new Mesh(new PlaneGeometry(420, 420), new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main(){
        vWorld = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      ${GLOW_COMMON}${DITHER}
      void main(){
        vec3 ray = normalize(vWorld - cameraPosition);
        float behind = smoothstep(4., 30., dot(vWorld.xz, normalize(uGlowDirection.xz)));
        vec3 c = mix(uOuter, glowColor(ray, 0.), mix(.16, 1., behind));
        gl_FragColor = vec4(max(c + grain(gl_FragCoord.xy) * .004, 0.), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  table.rotation.x = -Math.PI / 2;
  table.frustumCulled = false;
  return { wall, table, uniforms };
}
