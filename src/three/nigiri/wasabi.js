import { Color, Mesh, MeshPhysicalMaterial, SphereGeometry, Vector3 } from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

const SIZE = { length: 0.56, height: 0.3, width: 0.44 };

/** Secuil wasabi parut: gundukan lembut dengan butiran halus, sebesar ujung jari. */
export function createWasabi() {
  const geometry = new SphereGeometry(1, 120, 80);
  const noise = new ImprovedNoise();
  const p = new Vector3();
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    const lump = noise.noise(p.x * 1.6 + 3, p.y * 1.6, p.z * 1.6) * 0.3;
    const paste = noise.noise(p.x * 5, p.y * 5 + 9, p.z * 5) * 0.085;
    const grit = noise.noise(p.x * 13, p.y * 13, p.z * 13 + 4) * 0.034;
    const peak = Math.max(0, p.y) ** 3 * 0.22; // ujung yang tertarik saat dicolek
    p.multiplyScalar(1 + lump + paste + grit);
    position.setXYZ(i, p.x * SIZE.length, Math.max(p.y + peak, -0.3) * SIZE.height, p.z * SIZE.width);
  }
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshPhysicalMaterial({
    color: new Color('#8fa850'), roughness: 0.62, clearcoat: 0.35, clearcoatRoughness: 0.35,
    sheen: 0.6, sheenColor: new Color('#d5e39a'), sheenRoughness: 0.6,
  }));
}
