/** Rumus kaca wajik: alur berbentuk V di sisi bawah kaca, dilihat lewat pembiasan. */
export const GLASS_COMMON = /* glsl */ `
  uniform samplerCube uRoom;
  uniform sampler2D uWood;
  uniform vec3 uTint;
  uniform float uFocus, uBlur, uLight;
  varying vec3 vWorld;
  const vec2 LINE_A = vec2(.5299, .8480);
  const vec2 LINE_B = vec2(-.5299, .8480);
  const float PITCH = 1.36;
  const float HALF_W = .072;

  float hash1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
  float vnoise(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(hash1(i), hash1(i+1.), f); }
  vec3 room(vec3 dir, float lod){ return textureLod(uRoom, vec3(-dir.x, dir.yz), lod).rgb; }

  // Satu keluarga garis sejajar. Setiap alur: dua tepi terang dengan isi keabu-abuan.
  vec3 groove(vec2 p, vec3 ray, vec2 n, float blur, float px){
    float d = dot(p, n) / PITCH;
    float id = floor(d + .5);
    float jitter = (hash1(id + n.x * 7.) - .5) * .05;
    float x = (d - id - jitter) * PITCH;
    float along = dot(p, vec2(-n.y, n.x));
    float w = HALF_W * (.86 + .3 * hash1(id * 3.1 + n.x));
    float soft = px + blur;
    float keep = w / (w + blur * .75);
    float body = (1. - smoothstep(w - soft, w + soft, abs(x))) * keep;
    if (body < .003) return vec3(0.);
    float edge = smoothstep(w * .55 - soft, w * .92, abs(x)) * body;
    float side = clamp(x / max(w * .6, px * 2.), -1., 1.);
    vec3 cut = normalize(vec3(n.x * side * .74, .67, n.y * side * .74));
    vec3 light = room(reflect(ray, cut), 3.2);
    // pecahan cahaya di sepanjang alur: sebagian besar redup, sesekali menyala
    float seed = id * 17.3 + n.x * 5.;
    float facets = pow(vnoise(along * 1.35 + seed), 1.6);
    float spark = pow(vnoise(along * 3.9 + seed * 1.7), 10.) * 3.2;
    vec3 milk = mix(vec3(.21, .235, .215), vec3(.36, .33, .28), hash1(seed)) * (.04 + .27 * facets);
    vec3 c = milk * body + light * (.03 + .12 * edge) * (.2 + facets) * body;
    c += vec3(1., .94, .85) * edge * (.02 + .1 * facets + spark * .5);
    return c;
  }

  vec3 lattice(vec2 p, vec3 ray, float blur, float px){
    return groove(p, ray, LINE_A, blur, px) + groove(p, ray, LINE_B, blur, px);
  }

  // Yang terlihat di dalam kaca pada titik dasar p; warna sedikit terurai seperti kristal.
  vec3 inside(vec2 p, vec3 ray, float blur, float px){
    vec2 shift = ray.xz * .013 * (1. - smoothstep(0., .1, blur));
    vec3 c = lattice(p, ray, blur, px);
    if (max(max(c.r, c.g), c.b) > .001 && px < .03) {
      c.r = mix(c.r, lattice(p - shift, ray, blur, px).r, .8);
      c.b = mix(c.b, lattice(p + shift, ray, blur, px).b, .8);
    }
    float wood = texture2D(uWood, vec2(p.x * .05, p.y * .09)).r;
    vec3 base = vec3(.0052, .0047, .0042) + vec3(.03, .027, .024) * wood * wood;
    base += room(reflect(ray, vec3(0., 1., 0.)), 5.) * .012;
    return (base + c) * uTint;
  }

  // cahaya terkumpul di sekitar makanan dan padam ke arah teks
  float pool(vec2 w){ return .025 + .975 * exp(-dot(w / vec2(7.6, 12.), w / vec2(7.6, 12.))); }

  float focusBlur(){ return clamp((abs(length(cameraPosition - vWorld) - uFocus) - 3.4) * uBlur, 0., .7); }
`;

const OUTPUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

export const TOP_VERTEX = /* glsl */ `
  uniform mat4 textureMatrix;
  varying vec4 vMirror;
  varying vec3 vWorld;
  void main(){
    vMirror = textureMatrix * vec4(position, 1.);
    vWorld = (modelMatrix * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
  }`;

export const topFragment = (thickness) => /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec3 color;
  uniform float uShade;
  varying vec4 vMirror;
  ${GLASS_COMMON}
  void main(){
    vec3 view = normalize(vWorld - cameraPosition);
    vec2 w = vWorld.xz;
    vec2 ripple = vec2(sin(w.x*1.3 + w.y*.7) + sin(w.x*.55 - w.y*1.9), cos(w.y*1.6 - w.x*.4) + sin(w.x*2.1)) * .0016;
    vec3 up = normalize(vec3(ripple.x, 1., ripple.y));
    float cosV = clamp(dot(-view, up), 0., 1.);
    float fresnel = .04 + .96 * pow(1. - cosV, 5.);
    vec3 ray = refract(view, up, 1. / 1.5);
    vec2 p = w + ray.xz / max(-ray.y, .05) * ${thickness.toFixed(2)};
    vec2 fw = fwidth(p);
    float px = clamp(max(fw.x, fw.y) * 1.55, .004, .3);
    float blur = focusBlur();
    float lamp = uLight * pool(w);
    vec3 body = inside(p, ray, blur, px) * lamp;
    // garis panjang: pantulan tepi kaca di dalam lempeng
    float rails = exp(-pow((w.y - 2.65) / (.028 + px), 2.)) * .5 + exp(-pow((w.y + 1.7) / (.03 + px), 2.)) * .3;
    body += vec3(.5, .5, .45) * rails * (.25 + .9 * vnoise(w.x * .8)) * .32 * lamp / (1. + blur * 30.);
    float contact = 1. - uShade * .78 * exp(-pow(length(w / vec2(3.4, 1.75)), 4.));
    vec4 m = vMirror;
    m.xy += ripple * m.w * 2.;
    vec3 mirror = texture2DProj(tDiffuse, m).rgb;
    gl_FragColor = vec4(body * contact + mirror * clamp(fresnel * .72 + .01, 0., 1.), 1.);
    ${OUTPUT}
  }`;

export const EDGE_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vN;
  void main(){
    vWorld = (modelMatrix * vec4(position, 1.)).xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
  }`;

export const edgeFragment = (thickness) => /* glsl */ `
  varying vec3 vN;
  ${GLASS_COMMON}
  void main(){
    vec3 view = normalize(vWorld - cameraPosition);
    vec3 n = normalize(vN);
    float cosV = clamp(dot(-view, n), 0., 1.);
    float fresnel = .04 + .96 * pow(1. - cosV, 5.);
    vec3 ray = refract(view, n, 1. / 1.5);
    float drop = (vWorld.y + ${thickness.toFixed(2)}) / max(-ray.y, .06);
    vec2 p = vWorld.xz + ray.xz * min(drop, 9.);
    vec2 fw = fwidth(vWorld.xz);
    float px = clamp(max(fw.x, fw.y) * 1.1, .006, .3);
    float blur = focusBlur();
    vec3 body = inside(p, ray, blur, px * 2.2) * .45;

    // ujung alur wajik yang terpotong di sisi depan: garis tipis patah-patah, tidak pernah seragam
    float t = -vWorld.y / ${thickness.toFixed(2)};
    float cell = PITCH / LINE_A.x;
    // dua keluarga garis miring yang saling menyilang, tiap garis punya tebal dan terang sendiri
    float sx = vWorld.x / cell;
    float aa = .012 + px * .5 + blur;
    float cut = 0., rim = 0.;
    for (int k = 0; k < 2; k++) {
      float lean = k == 0 ? .5 : -.44;
      float at = sx + t * lean + float(k) * .31;
      float id = floor(at + .5);
      float off = (at - id - (hash1(id + float(k) * 5.) - .5) * .12) * cell * .86;
      float wide = .018 + .03 * hash1(id * 2.3 + float(k));
      float body_ = (1. - smoothstep(wide, wide + aa, abs(off))) * .05 / (.05 + blur * .5);
      float gain = .18 + .95 * pow(hash1(id * 1.7 + float(k) * 3.), 2.);
      cut += body_ * gain;
      rim += smoothstep(wide * .35, wide, abs(off)) * body_ * gain;
    }
    float facets = pow(vnoise(vWorld.x * 1.7 + 4.), 1.5);
    float glint = pow(vnoise(vWorld.x * 4.1 + 2.), 9.) * 3.5;
    vec3 crystal = vec3(.36, .4, .36) * (.05 + .42 * facets) * cut + vec3(1., .92, .8) * rim * (.03 + .2 * facets + glint);
    float bands = exp(-pow((t - .3) / .03, 2.)) * .16 + exp(-pow((t - .62) / .022, 2.)) * .22 + exp(-pow((t - .93) / .05, 2.)) * .3;
    crystal += vec3(.42, .42, .38) * bands * (.12 + facets) * .8;

    float bevel = smoothstep(.3, .6, n.y);
    vec3 shine = room(reflect(view, n), 2.6) * (fresnel * .8 + bevel * (.03 + .3 * pow(vnoise(vWorld.x * 2.3 + 1.), 5.)));
    vec3 milky = vec3(.5, .54, .5) * bevel * (.07 + .55 * pow(vnoise(vWorld.x * 1.5 + 8.), 3.));
    gl_FragColor = vec4(((body + crystal + milky) * uTint * uLight + shine) * pool(vec2(vWorld.x, 0.)), 1.);
    ${OUTPUT}
  }`;
