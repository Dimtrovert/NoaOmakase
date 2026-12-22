import { BufferAttribute, BufferGeometry } from 'three';

/** Irisan ikan (neta). Panjang mengikuti sumbu X, lebar sumbu Z. 1 unit = 1 cm. */
export const NETA = {
  halfWidth: 1.98,
  halfThickness: 0.34,
  lengthSteps: 200,
  ringSteps: 60,
};

/** Garis bawah neta saat menyelimuti nasi, diukur dari foto akami NOA. */
const DRAPED_LINE = [
  [-3.72, 0.02], [-3.3, 0.16], [-2.84, 0.6], [-2.2, 1.18], [-1.15, 1.64], [0, 1.8],
  [1.05, 1.78], [1.95, 1.62], [2.55, 1.26], [2.86, 0.76], [2.96, 0.34], [2.98, 0.02],
];
export const RICE_TOP = 1.8;

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function catmullRom(points, t) {
  const n = points.length - 1;
  const f = Math.min(n - 1e-6, Math.max(0, t * n));
  const i = Math.floor(f);
  const k = f - i;
  const p = [i - 1, i, i + 1, i + 2].map((j) => points[Math.min(n, Math.max(0, j))]);
  return [0, 1].map((c) => 0.5 * (
    2 * p[1][c] + (p[2][c] - p[0][c]) * k
    + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * k * k
    + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * k ** 3
  ));
}

/** Ubah garis lengkung menjadi daftar sudut dengan jarak antar titik yang sama. */
function resampleAngles(points, steps) {
  const dense = Array.from({ length: 2001 }, (_, i) => catmullRom(points, i / 2000));
  const travelled = [0];
  for (let i = 1; i < dense.length; i++) {
    travelled.push(travelled[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  }
  const total = travelled.at(-1);
  let k = 0;
  const at = (s) => {
    while (k < travelled.length - 2 && travelled[k + 1] < s) k++;
    const f = (s - travelled[k]) / (travelled[k + 1] - travelled[k]);
    return [0, 1].map((c) => dense[k][c] + (dense[k + 1][c] - dense[k][c]) * f);
  };
  const line = Array.from({ length: steps + 1 }, (_, i) => at((i / steps) * total));
  const angles = line.map((_, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(steps, i + 1)];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  });
  const middle = line.reduce((best, p, i) => (Math.abs(p[0]) < Math.abs(line[best][0]) ? i : best), 0);
  return { angles, middle, ds: total / steps };
}

const DRAPE = resampleAngles(DRAPED_LINE, NETA.lengthSteps);

/** Garis tengah irisan untuk satu pose. Panjangnya tetap, hanya sudutnya yang berubah. */
function buildSpine(drape) {
  const { angles, middle, ds } = DRAPE;
  const spine = new Array(angles.length);
  spine[middle] = { x: 0, y: 0, angle: angles[middle] * drape };
  for (const dir of [1, -1]) {
    for (let i = middle + dir; i >= 0 && i < angles.length; i += dir) {
      const prev = spine[i - dir];
      const angle = angles[i] * drape;
      const mean = (angle + prev.angle) / 2;
      spine[i] = { x: prev.x + dir * Math.cos(mean) * ds, y: prev.y + dir * Math.sin(mean) * ds, angle };
    }
  }
  return spine;
}

/** Penampang: persegi dengan tepi membulat. a = arah lebar, b = arah tebal. */
function crossSection(phi) {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  return { a: Math.sign(c) * Math.abs(c) ** 0.4, b: Math.sign(s) * Math.abs(s) ** 0.66 };
}

/** Bekas pisau: ujung kanan teriris menjadi beberapa bilah, seperti pada foto akami NOA. */
const CUTS = [0.44, 0.65, 0.83, 1.03];
const CUT_WIDTH = 0.0085;
function knifeCuts(u, a) {
  const line = u - a * 0.07 + 0.01 * Math.sin(a * 4.3 + 1);
  const groove = CUTS.reduce((sum, cut) => sum + Math.exp(-(((line - cut) / CUT_WIDTH) ** 2)), 0);
  const i = CUTS.findIndex((cut) => line < cut);
  if (i <= 0) return 0.05 * groove;
  const f = (line - CUTS[i - 1]) / (CUTS[i] - CUTS[i - 1]);
  // tiap bilah sedikit cembung dan turun selapis dari bilah sebelumnya
  return 0.05 * groove - 0.022 * Math.sin(Math.PI * f) ** 0.7 + 0.028 * i;
}

const roundEnd = (u, from, power = 2) => {
  const k = Math.max(0, (Math.abs(u) - from) / (1 - from));
  return Math.max(0, 1 - k ** power) ** 0.5;
};

function widthAt(u) {
  const left = 0.42 * smoothstep(0.38, 1, -u);
  const right = 0.08 * smoothstep(0.55, 1, u);
  return NETA.halfWidth * (1 - left - right) * (0.72 + 0.28 * roundEnd(u, u < 0 ? 0.93 : 0.985));
}

function thicknessAt(u) {
  const left = 0.62 * smoothstep(0.4, 0.98, -u);
  return NETA.halfThickness * (1 - left) * (0.06 + 0.94 * roundEnd(u, u < 0 ? 0.94 : 0.972, 2.4));
}

/** Lengkung ke samping: di tengah menyelimuti sisi nasi, di ekor kiri rebah di atas kaca. */
function lateralCurvature(u, drape) {
  const relaxed = 1 - 0.82 * smoothstep(0.5, 0.95, -u) - 0.5 * smoothstep(0.55, 0.95, u);
  return 0.025 + 0.66 * drape * relaxed;
}

/**
 * Posisi seluruh titik neta untuk satu pose; y = 0 adalah permukaan bawah di atas puncak nasi.
 * drape 0 = irisan datar yang baru dipotong, 1 = menyelimuti nasi.
 */
export function netaPositions(drape) {
  const { lengthSteps, ringSteps } = NETA;
  const spine = buildSpine(drape);
  const out = new Float32Array((lengthSteps + 1) * (ringSteps + 1) * 3);
  let o = 0;
  for (let i = 0; i <= lengthSteps; i++) {
    const u = (i / lengthSteps) * 2 - 1;
    const { x, y, angle } = spine[i];
    const halfW = widthAt(u);
    const halfT = thicknessAt(u);
    const curl = lateralCurvature(u, drape);
    for (let j = 0; j <= ringSteps; j++) {
      const { a, b } = crossSection((j / ringSteps) * Math.PI * 2);
      const edge = 1 - 0.52 * Math.abs(a) ** 3.2;
      const wave = 0.03 * Math.sin(u * 4.6 + a * 2.1 + 0.6) + 0.014 * Math.sin(u * 10.5 - a * 4.2);
      const relief = b > 0 ? (wave - knifeCuts(u, a) * smoothstep(0, 0.35, u + 0.1)) * b : 0;
      const n0 = halfT * edge * (b + 1) + relief;
      const bend = a * halfW * curl;
      const z = Math.sin(bend) / curl + Math.sin(bend) * n0;
      const n = (Math.cos(bend) - 1) / curl + Math.cos(bend) * n0;
      const shear = a * (0.22 - 0.1 * drape);
      out[o++] = x - Math.sin(angle) * n + Math.cos(angle) * shear;
      out[o++] = y + Math.cos(angle) * n + Math.sin(angle) * shear;
      out[o++] = z;
    }
  }
  return out;
}

export function createNetaGeometry(drape = 1) {
  const { lengthSteps, ringSteps } = NETA;
  const row = ringSteps + 1;
  const uvs = new Float32Array((lengthSteps + 1) * row * 2);
  const indices = [];
  for (let i = 0; i <= lengthSteps; i++) {
    for (let j = 0; j <= ringSteps; j++) {
      const { a, b } = crossSection((j / ringSteps) * Math.PI * 2);
      const side = Math.sign(a) * (1 - Math.max(0, b)) * 0.09;
      uvs[(i * row + j) * 2] = i / lengthSteps;
      uvs[(i * row + j) * 2 + 1] = 0.5 - (a * 0.5 + side) * 0.84;
    }
  }
  for (let i = 0; i < lengthSteps; i++) {
    for (let j = 0; j < ringSteps; j++) {
      const p = i * row + j;
      indices.push(p, p + row, p + 1, p + 1, p + row, p + row + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(netaPositions(drape), 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  smoothSeam(geometry, lengthSteps, ringSteps);
  return geometry;
}

/** Samakan normal di sambungan cincin supaya tidak muncul garis. */
function smoothSeam(geometry, lengthSteps, ringSteps) {
  const normal = geometry.attributes.normal;
  const row = ringSteps + 1;
  for (let i = 0; i <= lengthSteps; i++) {
    const a = i * row;
    const b = a + ringSteps;
    const x = normal.getX(a) + normal.getX(b);
    const y = normal.getY(a) + normal.getY(b);
    const z = normal.getZ(a) + normal.getZ(b);
    const len = Math.hypot(x, y, z) || 1;
    normal.setXYZ(a, x / len, y / len, z / len);
    normal.setXYZ(b, x / len, y / len, z / len);
  }
}
