import { CanvasTexture, Color, Vector2 } from 'three';
import { NOISE } from './noise.js';
import { createScreenQuad } from './screen-quad.js';

const GLYPH_SIZE = 512;
const FONT = "'Shippori NOA', 'Yu Mincho', 'Hiragino Mincho ProN', serif";

/** Kanji raksasa ditulis tegak ke kanvas 2D, lalu dipakai sebagai tekstur latar. */
export async function createKanjiTexture(text) {
  await document.fonts.load(`400 ${GLYPH_SIZE}px 'Shippori NOA'`, text);
  const canvas = document.createElement('canvas');
  canvas.width = GLYPH_SIZE;
  canvas.height = GLYPH_SIZE * text.length;
  const context = canvas.getContext('2d');
  context.font = `400 ${GLYPH_SIZE * 0.92}px ${FONT}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#fff';
  [...text].forEach((glyph, i) => context.fillText(glyph, GLYPH_SIZE / 2, GLYPH_SIZE * (i + 0.52)));
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  return { texture, length: text.length };
}

const FRAGMENT = /* glsl */ `
  uniform vec3 uGroundA, uGlowA, uGroundB, uGlowB;
  uniform sampler2D uKanjiA, uKanjiB;
  uniform float uLengthA, uLengthB, uInkA, uInkB, uWipe, uAspect, uTime;
  uniform vec2 uCenter, uDrift;
  varying vec2 vUv;

  ${NOISE}
  float kanji(sampler2D glyphs, float count, vec2 p){
    float tall = min(1.55, .62 * count);
    vec2 q = (p - uDrift) / vec2(tall / count, tall) + .5;
    vec2 inside = step(0., q) * step(q, vec2(1.));
    return texture2D(glyphs, q).a * inside.x * inside.y;
  }
  vec3 page(vec3 ground, vec3 glow, sampler2D glyphs, float count, float ink, vec2 p){
    float light = exp(-dot(p, p) * 1.9);
    vec3 c = mix(ground, glow, light * .62);
    c *= 1. - .3 * smoothstep(.55, 1.6, length(p));
    vec3 letter = ink > 0. ? c * .8 : mix(c, vec3(1., .97, .9), .13);
    c = mix(c, letter, kanji(glyphs, count, p));
    // serat kertas washi yang sangat halus
    return c * (1. + (fbm(p * vec2(34., 9.)) - .5) * .035);
  }
  void main(){
    vec2 p = (vUv - uCenter) * vec2(uAspect, 1.);
    // tinta merembes keluar dari potongan nigiri
    float edge = length(p) + (fbm(p * 3.2 + uTime * .04) - .5) * .5;
    float reach = uWipe * 2.6;
    float wet = smoothstep(reach + .015, reach - .015, edge);
    float rim = smoothstep(.16, 0., abs(edge - reach)) * step(.001, uWipe) * step(uWipe, .999);
    vec3 a = page(uGroundA, uGlowA, uKanjiA, uLengthA, uInkA, p);
    vec3 b = page(uGroundB, uGlowB, uKanjiB, uLengthB, uInkB, p);
    vec3 c = mix(a, b, wet) * (1. - rim * .22);
    c += (hash(gl_FragCoord.xy) - .5) / 255.;
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }`;

/** Halaman berwarna di belakang makanan; berganti lewat rembesan tinta. */
export function createInkBackdrop(pages) {
  const uniforms = {
    uGroundA: { value: new Color() }, uGlowA: { value: new Color() }, uKanjiA: { value: null }, uLengthA: { value: 1 }, uInkA: { value: 0 },
    uGroundB: { value: new Color() }, uGlowB: { value: new Color() }, uKanjiB: { value: null }, uLengthB: { value: 1 }, uInkB: { value: 0 },
    uWipe: { value: 1 }, uAspect: { value: 1 }, uTime: { value: 0 }, uCenter: { value: new Vector2(0.6, 0.5) }, uDrift: { value: new Vector2() },
  };
  const mesh = createScreenQuad({ uniforms, fragmentShader: FRAGMENT, order: -10 });

  function assign(slot, { ground, glow, ink, kanji }) {
    uniforms[`uGround${slot}`].value.set(ground);
    uniforms[`uGlow${slot}`].value.set(glow);
    uniforms[`uInk${slot}`].value = ink === 'dark' ? 1 : 0;
    uniforms[`uKanji${slot}`].value = kanji.texture;
    uniforms[`uLength${slot}`].value = kanji.length;
  }
  let shown = 0;
  assign('A', pages[0]);
  assign('B', pages[0]);

  function turnTo(index) {
    assign('A', pages[shown]);
    assign('B', pages[index]);
    shown = index;
    uniforms.uWipe.value = 0;
  }
  return { mesh, uniforms, turnTo };
}
