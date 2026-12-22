import { BufferAttribute, BufferGeometry } from 'three';

/** Satuan seluruh adegan nigiri: 1 unit = 1 cm. */
export const GRAIN_RINGS = 11;
export const GRAIN_SEGMENTS = 10;
export const GRAIN_VERTEX_COUNT = 2 + (GRAIN_RINGS - 1) * GRAIN_SEGMENTS;

/** Bentuk butir berbeda-beda supaya nasi tidak terlihat seperti hasil salinan. */
export const GRAIN_VARIANTS = [
  { half: 0.298, width: 0.122, bend: 0.055, taper: 0.1, notch: 0.036 },
  { half: 0.28, width: 0.127, bend: 0.03, taper: 0.17, notch: 0.026 },
  { half: 0.318, width: 0.119, bend: 0.08, taper: 0.06, notch: 0.034 },
  { half: 0.268, width: 0.126, bend: -0.04, taper: 0.14, notch: 0.044 },
];

function grainPoint(t, phi, variant) {
  // badan hampir silindris dengan ujung tumpul dan rusuk halus, seperti butir japonica yang matang
  const profile = Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 3.1)) * (1 + variant.taper * t);
  const facet = 1 + 0.045 * Math.cos(phi * 4 + 0.6) + 0.02 * Math.cos(phi * 2 + t * 2);
  const germ = variant.notch * Math.exp(-(((t - 0.72) / 0.2) ** 2)) * Math.max(0, Math.cos(phi));
  const radius = variant.width * profile * facet - germ;
  return [
    t * variant.half,
    Math.cos(phi) * radius + variant.bend * (0.4 - t * t),
    Math.sin(phi) * radius * 0.92,
  ];
}

/** Butir nasi: dua kutub dan cincin di antaranya, tanpa jahitan agar normalnya halus. */
export function createGrainGeometry(variantIndex) {
  const variant = GRAIN_VARIANTS[variantIndex];
  const positions = [...grainPoint(-1, 0, variant)];
  for (let ring = 1; ring < GRAIN_RINGS; ring++) {
    const t = -Math.cos((ring / GRAIN_RINGS) * Math.PI);
    for (let s = 0; s < GRAIN_SEGMENTS; s++) {
      positions.push(...grainPoint(t, (s / GRAIN_SEGMENTS) * Math.PI * 2, variant));
    }
  }
  positions.push(...grainPoint(1, 0, variant));

  const last = GRAIN_VERTEX_COUNT - 1;
  const at = (ring, s) => 1 + (ring - 1) * GRAIN_SEGMENTS + (s % GRAIN_SEGMENTS);
  const indices = [];
  for (let s = 0; s < GRAIN_SEGMENTS; s++) {
    indices.push(0, at(1, s + 1), at(1, s));
    indices.push(last, at(GRAIN_RINGS - 1, s), at(GRAIN_RINGS - 1, s + 1));
  }
  for (let ring = 1; ring < GRAIN_RINGS - 1; ring++) {
    for (let s = 0; s < GRAIN_SEGMENTS; s++) {
      indices.push(at(ring, s), at(ring + 1, s + 1), at(ring + 1, s));
      indices.push(at(ring, s), at(ring, s + 1), at(ring + 1, s + 1));
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
