import {
  Color, CylinderGeometry, DynamicDrawUsage, Euler, Group, InstancedMesh, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  Object3D, Vector2,
} from 'three';
import { createRandom } from '../../lib/random.js';
import { lerp } from '../../lib/math.js';

const BRISTLES = 900;
const BRISTLE_LENGTH = 1.55;
const FERRULE_Y = 1.75;

/** Gagang pernis hitam: dibubut lalu dipipihkan menjadi kuas datar. */
function createHandle() {
  const profile = [
    [0, 1.5], [0.98, 1.52], [1.0, 1.7], [0.96, 2.9], [0.8, 3.9], [0.5, 5.2], [0.42, 7.5], [0.46, 10.5], [0.4, 11.6], [0, 11.75],
  ].map(([x, y]) => new Vector2(x, y));
  const handle = new Mesh(
    new LatheGeometry(profile, 40),
    new MeshPhysicalMaterial({ color: '#0d0a09', roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.1 }),
  );
  handle.scale.z = 0.3;
  return handle;
}

function createBristles() {
  const random = createRandom(91);
  const geometry = new CylinderGeometry(0.026, 0.01, BRISTLE_LENGTH, 4, 1);
  geometry.translate(0, -BRISTLE_LENGTH / 2, 0);
  const mesh = new InstancedMesh(geometry, new MeshStandardMaterial({ roughness: 0.46 }), BRISTLES);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  const hairs = Array.from({ length: BRISTLES }, () => ({
    x: (random() * 2 - 1) * 0.92,
    z: (random() * 2 - 1) * 0.24,
    fan: random() * 0.05,
    length: 0.9 + random() * 0.14,
    give: 0.9 + random() * 0.2,
  }));
  hairs.forEach((_, i) => mesh.setColorAt(i, new Color('#3a2013').lerp(new Color('#120a07'), random())));
  const dummy = new Object3D();
  /** bend: seberapa jauh bulu kuas tertekuk karena diseret. */
  function bendTo(bend) {
    hairs.forEach((hair, i) => {
      dummy.position.set(hair.x, FERRULE_Y, hair.z);
      dummy.rotation.set(bend * hair.give + hair.z * 0.55, 0, hair.x * (hair.fan - 0.12));
      dummy.scale.set(1, hair.length, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  bendTo(0);
  return { mesh, bendTo };
}

/** Garis atas nigiri, dibaca dari bentuk neta, supaya ujung kuas selalu menempel. */
function createTopLine(positions, restY) {
  const BINS = 40;
  const [min, max] = [-3.6, 2.9];
  const top = new Array(BINS + 1).fill(-Infinity);
  for (let i = 0; i < positions.count; i++) {
    if (Math.abs(positions.getZ(i)) > 0.5) continue;
    const bin = Math.round(((positions.getX(i) - min) / (max - min)) * BINS);
    if (bin >= 0 && bin <= BINS) top[bin] = Math.max(top[bin], positions.getY(i) + restY);
  }
  return (amount) => {
    const f = Math.min(BINS - 1e-4, Math.max(0, amount * BINS));
    const i = Math.floor(f);
    return { x: lerp(min, max, f / BINS), y: lerp(top[i], top[i + 1], f - i), slope: (top[i + 1] - top[i]) / ((max - min) / BINS) };
  };
}

/** Kuas hake untuk mengoleskan nikiri. */
export function createBrush(drapedPositions, restY) {
  const topLine = createTopLine(drapedPositions, restY);
  const bristles = createBristles();
  const body = new Group();
  body.add(createHandle(), bristles.mesh);
  // sisi lebar kuas melintang terhadap irisan, gagangnya condong ke arah sapuan
  body.rotation.copy(new Euler(0, Math.PI / 2, 0));
  const brush = new Group();
  brush.add(body);
  brush.visible = false;

  /** travel: 0 = ujung kiri, 1 = ujung kanan. presence: 0 = di luar layar, 1 = menyentuh. */
  function update(travel, presence) {
    brush.visible = presence > 0.001;
    if (!brush.visible) return;
    const { x, y, slope } = topLine(travel);
    const away = (1 - presence) ** 1.4;
    brush.position.set(x + 0.25 + away * 5, y + 0.12 + away * 11, -away * 2);
    brush.rotation.z = -0.62 + Math.atan(slope) * 0.45 - away * 0.35;
    bristles.bendTo(presence * 0.42);
  }
  return { object: brush, update };
}
