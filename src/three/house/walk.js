import gsap from 'gsap';

/** Ketukan tiap perhentian teks, dan ujung cerita. */
export const STOPS = [
  { from: 0, to: 1.05 },
  { from: 2.25, to: 3.2 },
  { from: 4.0, to: 4.85 },
  { from: 5.75, to: 7.4 },
];
export const WALK_END = 7.4;

const ENTRANCE = 0.22; // meter; kamera masuk sejauh ini ke ruang konter, lalu mundur memperlihatkan seluruhnya

const START = {
  // letak kamera di ruangan yang sedang dilalui, dalam satuan ruangan itu
  room: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, zoom: 1,
  door: 0, dusk: 0, power: 0, dim: 1,
  fadeLobby: -0.5, fadeCorridor: -0.5,
};

/**
 * Jalan masuk: taman → pintu → lobi → lorong → konter.
 * `anchors` berisi titik 3D penting yang dihitung dari foto (pintu, bukaan lorong, ujung lorong) dan arah tolehan di lobi.
 */
export function createWalk({ anchors, calm }) {
  const state = { ...START };
  const line = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
  if (calm) stepThrough(line, state);
  else walkThrough(line, state, anchors);
  line.set({}, {}, WALK_END);
  return { state, seek: (progress) => { line.time(progress * WALK_END, true); } };
}

function walkThrough(line, state, { lobby, corridor, counter, turn }) {
  // halaman depan menuju pintu
  line.to(state, { z: lobby.z * 0.16, y: lobby.y * 0.3, duration: 1.05, ease: 'sine.in' }, 0)
    .to(state, { x: lobby.x, y: lobby.y, z: lobby.z, duration: 1.15, ease: 'power2.inOut' }, 1.05)
    .to(state, { dusk: 1, duration: 1.3 }, 0.35)
    .to(state, { door: 1, duration: 0.85, ease: 'power2.inOut' }, 0.85)
    .to(state, { room: 1, duration: 0.7 }, 1.45);
  // lobi: menyamping melewati patung
  line.to(state, { x: corridor.x, y: corridor.y, z: corridor.z, duration: 1.6, ease: 'sine.inOut' }, 2.2)
    .fromTo(state, { yaw: 0 }, { yaw: turn, duration: 0.7, immediateRender: false }, 2.2)
    .to(state, { yaw: 0, duration: 0.7 }, 2.9)
    .to(state, { room: 2, duration: 0.85 }, 2.6)
    .to(state, { fadeLobby: 1.25, duration: 0.8, ease: 'sine.inOut' }, 3.0);
  // lorong: terus berjalan ke ujung yang gelap
  line.to(state, { x: counter.x, y: counter.y, z: counter.z - ENTRANCE, duration: 2.0, ease: 'sine.inOut' }, 3.95)
    .fromTo(state, { pitch: 0 }, { pitch: -4.5, duration: 0.5, immediateRender: false }, 3.5)
    .to(state, { pitch: 0, duration: 1.1 }, 4.5)
    .to(state, { dim: 0.5, duration: 0.8, ease: 'sine.in' }, 4.6)
    .to(state, { fadeCorridor: 1.25, duration: 0.75 }, 4.8)
    .to(state, { room: 3, duration: 0.6 }, 5.0);
  // konter: lampunya sudah separuh menyala saat lorong melebur, jadi layar tidak pernah gelap total
  line.to(state, { power: 1, duration: 1.3, ease: 'sine.inOut' }, 4.45)
    .fromTo(state, { z: counter.z - ENTRANCE }, { z: counter.z, duration: 1.45, ease: 'sine.out', immediateRender: false }, 5.95);
}

/** Tanpa gerak kamera: empat foto diam yang berganti dengan lembut. */
function stepThrough(line, state) {
  line.set(state, { dusk: 1, door: 1 }, 1.4)
    .set(state, { room: 1 }, 1.65)
    .set(state, { room: 2, fadeLobby: 1.25 }, 3.6)
    .set(state, { room: 3, fadeCorridor: 1.25, power: 1 }, 5.5);
}
