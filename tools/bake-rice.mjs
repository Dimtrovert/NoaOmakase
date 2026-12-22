/**
 * Memadatkan butir nasi menjadi satu kepal, lalu menghitung bayangan lembutnya sekali saja.
 * Hasil: public/data/nigiri.bin. Jalankan: node tools/bake-rice.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Ray, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { createGrainGeometry, GRAIN_VARIANTS, GRAIN_VERTEX_COUNT } from '../src/three/nigiri/grain-geometry.js';
import { createNetaGeometry, RICE_TOP } from '../src/three/nigiri/neta-geometry.js';
import { KEY_PANEL } from '../src/three/nigiri/light-rig.js';
import { createRandom } from '../src/lib/random.js';
import { GRAIN_COUNT, overlapReport, packSegments, toGrains } from './rice-packing.mjs';

const MAGIC = 0x4e4f4131;
const AO_RAYS = 44;
const KEY_RAYS = 20;
const AO_DISTANCE = 1.5;
const MAX_WORKERS = 8;

function plain(geometry) {
  const g = new BufferGeometry();
  g.setAttribute('position', geometry.attributes.position.clone());
  g.setAttribute('normal', geometry.attributes.normal.clone());
  g.setIndex(geometry.index.clone());
  return g;
}

function groundGeometry(size = 30) {
  const g = new BufferGeometry();
  const s = size;
  g.setAttribute('position', new BufferAttribute(new Float32Array([-s, 0, -s, s, 0, -s, s, 0, s, -s, 0, s]), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  return g;
}

function hemisphere(normal, random) {
  const u = random();
  const phi = random() * Math.PI * 2;
  const r = Math.sqrt(u);
  const t = Math.abs(normal.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
  t.cross(normal).normalize();
  const b = new Vector3().crossVectors(normal, t);
  return new Vector3()
    .addScaledVector(t, r * Math.cos(phi))
    .addScaledVector(b, r * Math.sin(phi))
    .addScaledVector(normal, Math.sqrt(1 - u));
}

/** Seberapa terbuka satu titik terhadap ruangan (AO) dan terhadap panel lampu utama. */
function visibility(bvh, point, normal, random) {
  const origin = point.clone().addScaledVector(normal, 0.012);
  const ray = new Ray(origin);
  const cast = (direction, far) => {
    ray.direction.copy(direction);
    return bvh.raycastFirst(ray, DoubleSide, 0, far);
  };
  let open = 0;
  for (let i = 0; i < AO_RAYS; i++) {
    const hit = cast(hemisphere(normal, random), AO_DISTANCE);
    open += hit ? Math.min(1, (hit.distance / AO_DISTANCE) ** 0.8) : 1;
  }
  let lit = 0;
  for (let i = 0; i < KEY_RAYS; i++) {
    const target = new Vector3(
      KEY_PANEL.center[0] + (random() - 0.5) * KEY_PANEL.width,
      KEY_PANEL.center[1],
      KEY_PANEL.center[2] + (random() - 0.5) * KEY_PANEL.depth,
    );
    lit += cast(target.sub(origin).normalize(), 40) ? 0 : 1;
  }
  return [Math.round((open / AO_RAYS) * 255), Math.round((lit / KEY_RAYS) * 255)];
}

function buildWorld(segments) {
  const grains = toGrains(segments);
  const variants = GRAIN_VARIANTS.map((_, i) => createGrainGeometry(i));
  const placed = grains.map((g) => plain(variants[g.variant]).applyMatrix4(
    new Matrix4().compose(g.position, g.quaternion, new Vector3().setScalar(g.scale)),
  ));
  const neta = createNetaGeometry(1);
  neta.translate(0, RICE_TOP, 0);
  const rice = mergeGeometries([...placed, groundGeometry()]);
  return {
    grains,
    variants,
    neta,
    open: new MeshBVH(rice),
    closed: new MeshBVH(mergeGeometries([rice, plain(neta)])),
  };
}

function bakeGrain(world, index) {
  const { grains, variants, open, closed } = world;
  const grain = grains[index];
  const { position, normal } = variants[grain.variant].attributes;
  const random = createRandom(1000 + index);
  const out = new Uint8Array(GRAIN_VERTEX_COUNT * 4);
  for (let v = 0; v < GRAIN_VERTEX_COUNT; v++) {
    const p = new Vector3().fromBufferAttribute(position, v).multiplyScalar(grain.scale)
      .applyQuaternion(grain.quaternion).add(grain.position);
    const n = new Vector3().fromBufferAttribute(normal, v).applyQuaternion(grain.quaternion);
    out.set([...visibility(open, p, n, random), ...visibility(closed, p, n, random)], v * 4);
  }
  return out;
}

function bakeNeta({ neta, closed }) {
  const { position, normal } = neta.attributes;
  const random = createRandom(9);
  const out = new Uint8Array(position.count * 2);
  for (let v = 0; v < position.count; v++) {
    const p = new Vector3().fromBufferAttribute(position, v);
    const n = new Vector3().fromBufferAttribute(normal, v);
    out.set(visibility(closed, p, n, random), v * 2);
  }
  return out;
}

function runWorker(data) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: data });
    worker.once('message', resolve);
    worker.once('error', reject);
  });
}

async function main() {
  const segments = packSegments();
  console.log(overlapReport(segments));
  const workers = Math.max(1, Math.min(MAX_WORKERS, availableParallelism() - 2));
  const [netaLight, ...parts] = await Promise.all([
    runWorker({ segments, task: 'neta' }),
    ...Array.from({ length: workers }, (_, i) => runWorker({ segments, task: 'grains', first: i, step: workers })),
  ]);

  const grainLight = new Uint8Array(GRAIN_COUNT * GRAIN_VERTEX_COUNT * 4);
  parts.flat().forEach(({ index, light }) => grainLight.set(light, index * GRAIN_VERTEX_COUNT * 4));
  const transforms = new Float32Array(GRAIN_COUNT * 9);
  toGrains(segments).forEach((g, i) => transforms.set(
    [...g.position.toArray(), ...g.quaternion.toArray(), g.scale, g.variant], i * 9,
  ));
  const header = new Uint32Array([MAGIC, GRAIN_COUNT, GRAIN_VERTEX_COUNT, netaLight.length / 2]);
  const file = Buffer.concat([header, transforms, grainLight, netaLight]
    .map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)));
  mkdirSync('public/data', { recursive: true });
  writeFileSync('public/data/nigiri.bin', file);
  console.log(`public/data/nigiri.bin ${(file.length / 1024).toFixed(0)} KB, ${workers + 1} worker`);
}

function work({ segments, task, first, step }) {
  const world = buildWorld(segments);
  if (task === 'neta') return bakeNeta(world);
  const result = [];
  for (let index = first; index < GRAIN_COUNT; index += step) result.push({ index, light: bakeGrain(world, index) });
  return result;
}

if (isMainThread) await main();
else parentPort.postMessage(work(workerData));
