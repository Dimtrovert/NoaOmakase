import { Mesh, MirroredRepeatWrapping, NoColorSpace, ShaderMaterial, Vector3, Vector4 } from 'three';
import { inTurn } from '../../lib/idle.js';
import { PHOTO_HELPERS, PHOTO_VERTEX, createPhotoGeometry, measurePhoto } from '../shared/photo-depth.js';
import { PHOTO_SURFACE, attachGround, createSurface } from '../shared/photo-surface.js';
import { loadPhoto } from '../shared/photo-texture.js';

const NOWHERE = new Vector4(2, 2, 3, 3);

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap, uDetail;
  uniform vec4 uHole, uDetailRect;   // xy = kiri bawah, zw = kanan atas, dalam uv foto
  uniform vec3 uTint; uniform float uContrast, uFade, uGain, uPower, uSwitchable, uLampsFrom, uShadow, uSpill;
  #ifdef LAYERS
    uniform sampler2D uPlate, uMask; uniform float uParted;
  #endif
  ${PHOTO_HELPERS}
  ${PHOTO_SURFACE}
  float inside(vec2 p, vec4 r){ return step(r.x, p.x) * step(p.x, r.z) * step(r.y, p.y) * step(p.y, r.w); }

  void main(){
    Surface seen = seenSurface();
    vec2 uv = seen.uv;
    if (inside(uv, uHole) > .5) discard;
    vec3 c = textureGrad(uMap, uv, seen.dx, seen.dy).rgb;
    vec2 d = (uv - uDetailRect.xy) / (uDetailRect.zw - uDetailRect.xy);
    vec2 edge = smoothstep(vec2(0.), vec2(.09), d) * smoothstep(vec2(0.), vec2(.09), 1. - d);
    c = mix(c, texture2D(uDetail, clamp(d, 0., 1.)).rgb, edge.x * edge.y);
    #ifdef LAYERS
      c = mix(c, texture2D(uPlate, uv).rgb, texture2D(uMask, uv).r * uParted); // pepohonannya digambar terpisah, lihat facade.js
    #endif
    c *= insidePhoto() * (1. - uShadow * smoothstep(0., .05, seen.hidden));
    c *= smoothstep(0., .1, uv.y); // foto menggelap ke tepi bawahnya; di luar foto tidak ada apa-apa yang bisa ditarik

    // lampu ruangan menyala dari tengah ke tepi; panel lampunya selalu sedikit lebih dulu
    float reach = smoothstep(0., .3, uPower * 1.6 - abs(uv.x - .48) * 1.35);
    float lamp = smoothstep(uLampsFrom, uLampsFrom + .28, uv.y) * smoothstep(.22, .6, max(c.r, c.g));
    float lit = mix(reach * uPower, reach, lamp);
    c *= mix(1., mix(.03, 1., lit), uSwitchable);

    c = pow(max(c, vec3(0.)), vec3(uContrast)) * uTint * uGain;
    // cahaya hangat dari dalam tumpah ke dinding di sekitar pintu
    vec2 glow = (uv - (uHole.xy + uHole.zw) * .5) * vec2(1.35, 1.);
    c *= 1. + vec3(2.6, 1.35, .5) * uSpill * exp(-dot(glow, glow) * 34.);
    c += (hash(gl_FragCoord.xy) - .5) / 255.;
    float alpha = melt(uFade, seen.near, uv);
    if (alpha < .004) discard;
    gl_FragColor = vec4(c, alpha);
    #include <colorspace_fragment>
  }`;

/**
 * Satu ruangan rumah NOA dari satu foto. `switchable` = 1 bila lampunya bisa dinyalakan;
 * `lampsFrom` = tinggi (0 bawah, 1 atas) mulai dari mana panel lampu berada; `layers` = uniform dinding di balik pepohonan;
 * `nearUrl` = peta kedalaman rapat, untuk ruangan yang tepi bendanya perlu dicari per piksel (lihat photo-surface.js).
 */
export async function createRoom({ entry, depths, url, nearUrl, renderer, fov, near, far, order, shadow, switchable = 0, lampsFrom = 0.62, layers }) {
  const [map, nearMap] = await Promise.all([
    loadPhoto(url, renderer, { wrapping: MirroredRepeatWrapping }),
    nearUrl && loadPhoto(nearUrl, renderer, { colorSpace: NoColorSpace, mipmaps: false }),
  ]);
  const photo = measurePhoto({ entry, depths, fov, near, far });
  const geometry = await inTurn(() => createPhotoGeometry(entry, photo));
  if (nearMap) await inTurn(() => attachGround(geometry, entry, depths));
  const surface = nearMap && createSurface({ map: nearMap, tall: photo.tall, wide: photo.wide, near, far });

  const uniforms = {
    uMap: { value: map }, uDetail: { value: map }, uHole: { value: NOWHERE.clone() }, uDetailRect: { value: NOWHERE.clone() },
    uTint: { value: new Vector3(1, 1, 1) }, uContrast: { value: 1 }, uFade: { value: -0.5 }, uGain: { value: 1 },
    uPower: { value: 1 }, uSwitchable: { value: switchable }, uLampsFrom: { value: lampsFrom }, uShadow: { value: shadow }, uSpill: { value: 0 },
  };
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms: { ...uniforms, ...layers, ...surface?.uniforms },
    defines: { ...(layers && { LAYERS: '' }), ...(surface && { SURFACE: '' }) },
    vertexShader: PHOTO_VERTEX,
    fragmentShader,
    transparent: true,
  }));
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  mesh.onBeforeRender = (gl, _scene, camera) => {
    gl.clearDepth(); // tiap ruangan digambar di lapisannya sendiri, dari yang terjauh dalam cerita ke yang sekarang
    surface?.lookFrom(camera, mesh);
  };

  const { pointAt, pixelAt, coverTangent, tall, wide } = photo;
  return { mesh, uniforms, pointAt, pixelAt, coverTangent, reach: { tall, wide }, nearest: near, entry };
}
