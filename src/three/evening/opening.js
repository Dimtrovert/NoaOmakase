import { Camera, Mesh, Scene, ShaderMaterial, Vector2 } from 'three';
import { inTurn } from '../../lib/idle.js';
import { isWide } from '../../lib/layout.js';
import { lerp } from '../../lib/math.js';
import { PHOTO_HELPERS, PHOTO_VERTEX, createPhotoGeometry, loadDepths, measurePhoto } from '../shared/photo-depth.js';
import { loadPhoto } from '../shared/photo-texture.js';
import { cardCorners, readCard } from './opening-card.js';
import { frameOpening } from './opening-frame.js';
import { openingAmount, openingApproach } from './poses.js';

const PHOTO = { width: 1440, height: 1797, cols: 241, rows: 301 };
/** Dicocokkan supaya kartu menu pada foto menjadi persegi panjang di 3D. Satuannya kira-kira meter. */
const LENS = { fov: 26, near: 0.8, far: 1.28 };
const APPROACH = 0.16; // bagian jarak ke kartu menu yang ditempuh kamera
const SWAY = 0.014;
const CLIP = { near: 0.02, far: 10 };
/** Di layar lebar sisi kiri foto larut ke marmer 3D, di bawah judul. Bagian lebar layar. */
const BLEND = { wide: [0.32, 0.45], tall: [-1, -0.5] };

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap; uniform vec2 uBlend; uniform float uFade, uGain;
  ${PHOTO_HELPERS}
  void main(){
    vec3 c = texture2D(uMap, vUv).rgb * edgeShade(.35) * insidePhoto() * uGain;
    float across = vClip.x / vClip.w * .5 + .5;
    float alpha = melt(uFade, vNear, vUv) * smoothstep(uBlend.x, uBlend.y, across);
    if (alpha < .004) discard;
    gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., alpha);
    #include <colorspace_fragment>
  }`;

/** Mengarahkan kamera supaya foto menempati bingkainya di layar, tanpa mengubah perspektif foto itu. */
function aim(camera, { left, top, width, height }, { wide, tall }) {
  const across = (x) => ((2 * (x - left)) / width - 1) * wide * CLIP.near;
  const upward = (y) => (1 - (2 * (y - top)) / height) * tall * CLIP.near;
  camera.projectionMatrix.makePerspective(across(0), across(1), upward(0), upward(1), CLIP.near, CLIP.far);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

/** Foto meja NOA dari kursi tamu, dengan menu terselip di serbet. Didekati kamera, lalu melebur ke konter 3D. */
export async function createOpening({ base, renderer, quality, reducedMotion }) {
  const [map, depths] = await Promise.all([
    loadPhoto(`${base}img/photo/opening${quality.modest ? '-sm' : ''}.webp`, renderer),
    loadDepths(`${base}data/opening.bin`),
  ]);
  const photo = measurePhoto({ entry: PHOTO, depths, ...LENS });
  const geometry = await inTurn(() => createPhotoGeometry(PHOTO, photo));
  const uniforms = { uMap: { value: map }, uBlend: { value: new Vector2() }, uFade: { value: -0.3 }, uGain: { value: 1 } };
  const mesh = new Mesh(geometry, new ShaderMaterial({ uniforms, vertexShader: PHOTO_VERTEX, fragmentShader, transparent: true }));
  mesh.frustumCulled = false;
  mesh.onBeforeRender = (gl) => gl.clearDepth(); // selalu di atas konter
  const scene = new Scene();
  scene.add(mesh);
  const camera = new Camera();
  const printed = readCard(photo.pointAt);

  function place(beat, { x, y }) {
    const travel = reducedMotion ? 0 : openingApproach(beat) * APPROACH;
    camera.position.copy(printed.middle).multiplyScalar(travel);
    camera.position.x += x * SWAY;
    camera.position.y -= y * SWAY;
    camera.updateMatrixWorld();
  }

  return {
    scene,
    camera,
    resize({ aspect }) {
      aim(camera, frameOpening({ aspect }), photo);
      uniforms.uBlend.value.fromArray(isWide(aspect) ? BLEND.wide : BLEND.tall);
    },
    /** Letak kartu menu pada foto di layar, setelah ditarik sejauh `slide` dari serbet. */
    cardOnScreen: (slide, ratio) => cardCorners(printed, { slide, ratio, camera }),
    update({ beat, pointer }) {
      const amount = openingAmount(beat);
      scene.visible = amount > 0;
      if (!scene.visible) return;
      place(beat, pointer);
      uniforms.uFade.value = lerp(1.25, -0.3, amount);
      uniforms.uGain.value = lerp(0.35, 1, amount);
    },
  };
}
