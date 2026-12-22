const SETTLED = 1e-4;

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const lerp = (from, to, amount) => from + (to - from) * amount;

export function smoothstep(edge0, edge1, value) {
  const t = clamp((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function mapRange(value, inMin, inMax, outMin, outMax) {
  return lerp(outMin, outMax, clamp((value - inMin) / (inMax - inMin)));
}

/** Mendekati tujuan dengan kecepatan yang sama di layar 60 Hz maupun 144 Hz. */
export function damp(current, target, lambda, dt) {
  if (Math.abs(target - current) < SETTLED) return target;
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}
