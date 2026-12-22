/** Menyusun butir nasi menjadi satu kepal: butir saling mendorong sampai tidak bertumpuk. */
import { Quaternion, Vector3 } from 'three';
import { GRAIN_VARIANTS } from '../src/three/nigiri/grain-geometry.js';
import { createRandom } from '../src/lib/random.js';

export const GRAIN_COUNT = Number(process.env.GRAINS ?? 480);
const RADIUS = 0.125;
const SEGMENT = 0.32;
const CONTACT = RADIUS * 2 * 0.93;
const ITERATIONS = 1400;
const PUSH = 0.32;
const LOAF = { cy: 0.82, a: 2.62, up: 1.0, down: 1.1, c: 1.24, n: 3, m: 2.4 };

const AXES = [0, 1, 2];
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Dorong satu titik ke dalam bentuk kepal nasi. */
function contain(p, o) {
  const x = p[o];
  const y = p[o + 1] - LOAF.cy;
  const z = p[o + 2];
  const b = (y > 0 ? LOAF.up : LOAF.down) - RADIUS;
  const xz = (Math.abs(x) / (LOAF.a - RADIUS)) ** LOAF.n + (Math.abs(z) / (LOAF.c - RADIUS)) ** LOAF.n;
  const f = xz ** (LOAF.m / LOAF.n) + (Math.abs(y) / b) ** LOAF.m;
  if (f > 1) {
    const k = f ** (-1 / LOAF.m);
    p[o] = x * k;
    p[o + 1] = LOAF.cy + y * k;
    p[o + 2] = z * k;
  }
  p[o + 1] = Math.max(p[o + 1], RADIUS * 0.9);
}

/** Titik terdekat antara dua ruas garis (sumbu dua butir). */
function closestParams(E, i, j) {
  const d1 = AXES.map((k) => E[i + 3 + k] - E[i + k]);
  const d2 = AXES.map((k) => E[j + 3 + k] - E[j + k]);
  const r = AXES.map((k) => E[i + k] - E[j + k]);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const a = dot(d1, d1);
  const e = dot(d2, d2);
  const f = dot(d2, r);
  const c = dot(d1, r);
  const b = dot(d1, d2);
  const den = a * e - b * b;
  let s = den > 1e-9 ? clamp01((b * f - c * e) / den) : 0.5;
  let t = (b * s + f) / e;
  if (t < 0 || t > 1) {
    t = clamp01(t);
    s = clamp01((b * t - c) / a);
  }
  return [s, t];
}

function gap(E, i, j, s, t) {
  return AXES.map((k) => E[i + k] + (E[i + 3 + k] - E[i + k]) * s - E[j + k] - (E[j + 3 + k] - E[j + k]) * t);
}

function scatter(random) {
  const E = new Float64Array(GRAIN_COUNT * 6);
  for (let g = 0; g < GRAIN_COUNT; g++) {
    const centre = [(random() * 2 - 1) * 2.5, 0.2 + random() * 1.6, (random() * 2 - 1) * 1.1];
    const dir = new Vector3(random() * 2 - 1, (random() * 2 - 1) * 0.55, random() * 2 - 1).normalize();
    AXES.forEach((k) => {
      const v = dir.getComponent(k) * SEGMENT * 0.5;
      E[g * 6 + k] = centre[k] - v;
      E[g * 6 + 3 + k] = centre[k] + v;
    });
  }
  return E;
}

function separate(E, i, j) {
  const reach = SEGMENT + CONTACT;
  const mx = (E[i] + E[i + 3] - E[j] - E[j + 3]) * 0.5;
  const my = (E[i + 1] + E[i + 4] - E[j + 1] - E[j + 4]) * 0.5;
  const mz = (E[i + 2] + E[i + 5] - E[j + 2] - E[j + 5]) * 0.5;
  if (mx * mx + my * my + mz * mz > reach * reach) return;
  const [s, t] = closestParams(E, i, j);
  const n = gap(E, i, j, s, t);
  const d = Math.hypot(...n);
  if (d >= CONTACT || d < 1e-6) return;
  const push = ((CONTACT - d) / d) * PUSH;
  AXES.forEach((k) => {
    E[i + k] += n[k] * push * (1 - s);
    E[i + 3 + k] += n[k] * push * s;
    E[j + k] -= n[k] * push * (1 - t);
    E[j + 3 + k] -= n[k] * push * t;
  });
}

function settle(E, o) {
  contain(E, o);
  contain(E, o + 3);
  const d = AXES.map((k) => E[o + 3 + k] - E[o + k]);
  const fix = (SEGMENT / (Math.hypot(...d) || 1) - 1) * 0.5;
  AXES.forEach((k) => {
    E[o + k] -= d[k] * fix;
    E[o + 3 + k] += d[k] * fix;
  });
}

export function overlapReport(E) {
  let worst = 0;
  let bad = 0;
  for (let i = 0; i < E.length; i += 6) {
    for (let j = i + 6; j < E.length; j += 6) {
      const depth = CONTACT - Math.hypot(...gap(E, i, j, ...closestParams(E, i, j)));
      worst = Math.max(worst, depth);
      if (depth > RADIUS * 0.35) bad++;
    }
  }
  return `tumpang tindih terdalam ${worst.toFixed(3)} cm, pasangan bermasalah ${bad}`;
}

export function packSegments() {
  const E = scatter(createRandom(20261222));
  for (let it = 0; it < ITERATIONS; it++) {
    const calm = 1 - it / ITERATIONS;
    for (let i = 0; i < E.length; i += 3) E[i + 1] -= 0.006 * calm;
    for (let i = 0; i < E.length; i += 6) {
      for (let j = i + 6; j < E.length; j += 6) separate(E, i, j);
    }
    for (let i = 0; i < E.length; i += 6) settle(E, i);
  }
  return E;
}

/** Ruas garis -> posisi, putaran, ukuran, dan bentuk tiap butir, diurutkan dari bawah. */
export function toGrains(E) {
  const random = createRandom(5);
  const X = new Vector3(1, 0, 0);
  const grains = Array.from({ length: GRAIN_COUNT }, (_, g) => {
    const o = g * 6;
    const dir = new Vector3(...AXES.map((k) => E[o + 3 + k] - E[o + k])).normalize();
    const roll = new Quaternion().setFromAxisAngle(X, random() * Math.PI * 2);
    return {
      position: new Vector3(...AXES.map((k) => (E[o + k] + E[o + 3 + k]) / 2)),
      quaternion: new Quaternion().setFromUnitVectors(X, dir).multiply(roll),
      scale: 0.95 + random() * 0.12,
      variant: Math.floor(random() * GRAIN_VARIANTS.length),
    };
  });
  return grains.sort((p, q) => p.position.y - q.position.y);
}
