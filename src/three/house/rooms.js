import manifest from '../../content/house.json';
import { loadDepths } from '../shared/photo-depth.js';
import { createFacade } from './facade.js';
import { createRoom } from './room.js';
import { createShapedRoom } from './shaped-room.js';

/**
 * Perkiraan bukaan lensa dan jangkauan tiap foto; satuannya kira-kira meter. `light` = foto yang lebih ringan untuk ponsel.
 * `opening` = jalan ke ruangan berikutnya pada foto itu, bagian jarak ke sana yang ditempuh kamera, dan arah tolehannya
 * selama berjalan (derajat, ke kanan positif). Di foto tegak jalannya di tepi kanan, jadi kamera menoleh sedikit ke kiri.
 */
const FACADE = { name: 'facade', create: createFacade, fov: 40, near: 3.4, far: 11, order: 6, shadow: 0 };
const LOBBY = {
  wide: { room: { name: 'lobby', fov: 58, near: 1.15, far: 6.6, order: 4, shadow: 0.5 }, lift: 0, opening: { x: 1190, y: 440, walk: 0.17, turn: 4 } },
  tall: {
    room: { name: 'lobby-tall', light: 'lobby-tall-md', fov: 60, near: 1.15, far: 6.6, order: 4, shadow: 0.5 },
    lift: 0.06,
    opening: { x: 1310, y: 800, walk: 0.15, turn: -3 },
  },
};
const CORRIDOR = { name: 'corridor', light: 'corridor-md', fov: 62, near: 0.95, far: 15, order: 2, shadow: 0.6 };
const CORRIDOR_END = { x: 687, y: 822, walk: 0.3 };
const COUNTER = {
  wide: { room: { name: 'counter', fov: 46, near: 1.1, far: 6.2, order: 0, shadow: 0.25, switchable: 1 }, lift: 0 },
  tall: {
    room: { name: 'counter-tall', light: 'counter-tall-md', fov: 58, near: 0.9, far: 7, order: 0, shadow: 0.25, switchable: 1, lampsFrom: 0.48 },
    lift: 0.13,
  },
};

/** Pemuat ruangan dari foto dan kisi kedalamannya. */
export function createRoomLoader({ base, renderer, modest }) {
  return async function loadRoom({ light, create = createRoom, ...plan }) {
    const depths = await loadDepths(`${base}data/house/${plan.name}.bin`);
    const folder = `${base}img/house/`;
    return create({ ...plan, entry: manifest[plan.name], depths, renderer, url: `${folder}${(modest && light) || plan.name}.webp`, nearUrl: `${folder}${plan.name}-near.webp` });
  };
}

/** Empat ruangan rumah. Tampak depan didahulukan karena paling dulu terlihat. */
export async function loadRooms(loadRoom, aspect) {
  const facade = await loadRoom(FACADE);
  const [lobby, corridor, counter] = await Promise.all([
    createShapedRoom(loadRoom, LOBBY, aspect), loadRoom(CORRIDOR), createShapedRoom(loadRoom, COUNTER, aspect),
  ]);
  return { facade, lobby, corridor, counter };
}

/** Menyesuaikan foto lobi dan konter dengan bentuk layar. `arrange` dipanggil tiap satu foto berganti; foto yang gagal tidak menahan yang lain. */
export function fitRooms({ lobby, counter }, aspect, arrange) {
  return Promise.all([lobby, counter].map(async (room) => {
    try {
      if (await room.fit(aspect)) arrange();
    } catch (error) {
      console.error('Foto ruangan untuk bentuk layar ini gagal dimuat, foto sebelumnya tetap dipakai.', error);
    }
  }));
}

/** Menyusun ruangan berurutan: tiap ruangan berawal di titik kamera meninggalkan yang sebelumnya. */
export function chainRooms({ lobby, corridor, counter }, doorCenter) {
  const wayTo = (room, { x, y, walk }) => room.pointAt(x, y).multiplyScalar(walk);
  lobby.mesh.position.set(doorCenter.x, doorCenter.y + 0.1, doorCenter.z - 0.2);
  corridor.mesh.position.copy(lobby.mesh.position).add(wayTo(lobby, lobby.opening));
  counter.mesh.position.copy(corridor.mesh.position).add(wayTo(corridor, CORRIDOR_END));
  const [first, second, third] = [lobby, corridor, counter].map(({ mesh }) => mesh.position.clone());
  return { lobby: first, corridor: second, counter: third, turn: lobby.opening.turn };
}
