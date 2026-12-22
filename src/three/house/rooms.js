import manifest from '../../content/house.json';
import { loadDepths } from '../shared/photo-depth.js';
import { createFacade } from './facade.js';
import { createRoom } from './room.js';

/** Perkiraan bukaan lensa dan jangkauan tiap foto; satuannya kira-kira meter. `light` = foto yang lebih ringan untuk ponsel. */
const FACADE = { name: 'facade', create: createFacade, fov: 40, near: 3.4, far: 11, order: 6, shadow: 0 };
const LOBBY = { name: 'lobby', fov: 58, near: 1.15, far: 6.6, order: 4, shadow: 0.5 };
const CORRIDOR = { name: 'corridor', light: 'corridor-md', fov: 62, near: 0.95, far: 15, order: 2, shadow: 0.6 };
const LOBBY_OPENING = { x: 1190, y: 440, walk: 0.17 };
const CORRIDOR_END = { x: 687, y: 822, walk: 0.3 };

/** Pemuat ruangan. `data` = berkas kedalamannya; satu berkas bisa dipakai beberapa ruangan dan cukup diunduh sekali. */
export function createRoomLoader({ base, renderer, modest }) {
  const grids = new Map();

  function depthsOf(data) {
    if (!grids.has(data)) {
      grids.set(data, loadDepths(`${base}data/${data}.bin`).catch((error) => { grids.delete(data); throw error; })); // yang gagal boleh dicoba lagi
    }
    return grids.get(data);
  }

  return async function loadRoom({ data = 'house', light, create = createRoom, ...plan }) {
    const entry = manifest[plan.name];
    const depths = (await depthsOf(data)).subarray(entry.offset, entry.offset + entry.cols * entry.rows);
    return create({ ...plan, entry, depths, renderer, url: `${base}img/house/${(modest && light) || plan.name}.webp` });
  };
}

/** Ruangan sebelum konter, dimuat bergiliran supaya gulir tetap halus. */
export async function loadHallway(loadRoom) {
  return { facade: await loadRoom(FACADE), lobby: await loadRoom(LOBBY), corridor: await loadRoom(CORRIDOR) };
}

/** Menyusun empat ruangan berurutan: tiap ruangan berawal di titik kamera meninggalkan yang sebelumnya. */
export function chainRooms({ lobby, corridor, counter }, doorCenter) {
  lobby.mesh.position.set(doorCenter.x, doorCenter.y + 0.1, doorCenter.z - 0.2);
  const opening = lobby.pointAt(LOBBY_OPENING.x, LOBBY_OPENING.y).multiplyScalar(LOBBY_OPENING.walk);
  corridor.mesh.position.copy(lobby.mesh.position).add(opening);
  const end = corridor.pointAt(CORRIDOR_END.x, CORRIDOR_END.y).multiplyScalar(CORRIDOR_END.walk);
  counter.mesh.position.copy(corridor.mesh.position).add(end);
  return { lobby: lobby.mesh.position, corridor: corridor.mesh.position, counter: counter.mesh.position };
}
