import { MathUtils, PerspectiveCamera, Scene, Vector3 } from 'three';
import manifest from '../../content/house.json';
import { lerp } from '../../lib/math.js';
import { createDoors } from './doors.js';
import { createRoom } from './room.js';
import { createWalk } from './walk.js';

const { degToRad } = MathUtils;
/** Perkiraan bukaan lensa dan jangkauan tiap foto; satuannya kira-kira meter. */
const ROOMS = [
  { name: 'facade', fov: 40, near: 3.4, far: 11, order: 6, shadow: 0 },
  { name: 'lobby', fov: 58, near: 1.15, far: 6.6, order: 4, shadow: 0.5 },
  { name: 'corridor', fov: 62, near: 0.95, far: 15, order: 2, shadow: 0.6 },
  { name: 'counter', fov: 46, near: 1.1, far: 6.2, order: 0, shadow: 0.25 },
];
const LOBBY_OPENING = { x: 1190, y: 440, walk: 0.17 };
const CORRIDOR_END = { x: 687, y: 822, walk: 0.3 };
const MARGIN = 0.94; // sisakan tepi foto untuk gerak kecil kamera
const DUSK = { tint: new Vector3(0.5, 0.46, 0.55), contrast: 1.3 };
const DAY = new Vector3(0.94, 0.9, 0.85);

async function loadHouse(base) {
  const response = await fetch(`${base}data/house.bin`);
  if (!response.ok) throw new Error(`Ruangan gagal dimuat (${response.status})`);
  return new Uint16Array(await response.arrayBuffer());
}

/** Menyusun empat ruangan berurutan: tiap ruangan berawal di titik kamera meninggalkan yang sebelumnya. */
function chainRooms(rooms, doorCenter) {
  const [, lobby, corridor, counter] = rooms;
  lobby.mesh.position.set(doorCenter.x, doorCenter.y + 0.1, doorCenter.z - 0.2);
  const opening = lobby.pointAt(LOBBY_OPENING.x, LOBBY_OPENING.y).multiplyScalar(LOBBY_OPENING.walk);
  corridor.mesh.position.copy(lobby.mesh.position).add(opening);
  const end = corridor.pointAt(CORRIDOR_END.x, CORRIDOR_END.y).multiplyScalar(CORRIDOR_END.walk);
  counter.mesh.position.copy(corridor.mesh.position).add(end);
  return { lobby: lobby.mesh.position, corridor: corridor.mesh.position, counter: counter.mesh.position };
}

export async function createHouseChapter({ renderer, quality, reducedMotion }) {
  const base = import.meta.env.BASE_URL;
  const depths = await loadHouse(base);
  const rooms = [];
  for (const room of ROOMS) {
    const entry = manifest[room.name];
    rooms.push(await createRoom({
      ...room, entry, renderer,
      depths: depths.subarray(entry.offset, entry.offset + entry.cols * entry.rows),
      url: `${base}img/house/${room.name}${quality.modest ? '-sm' : ''}.webp`,
    }));
  }
  const [facade, lobby, corridor, counter] = rooms;
  const doors = await createDoors({ facade, base, renderer });
  const anchors = chainRooms(rooms, doors.center);
  counter.uniforms.uSwitchable.value = 1;

  const scene = new Scene();
  scene.add(...rooms.map((room) => room.mesh), doors.group);
  const camera = new PerspectiveCamera(40, 1, 0.02, 60);
  const { state, seek } = createWalk({ anchors, calm: reducedMotion });
  const spots = [new Vector3(), anchors.lobby, anchors.corridor, anchors.counter];
  let aspect = 1;

  function placeCamera(time, pointer) {
    const from = Math.min(Math.floor(state.room), rooms.length - 1);
    const to = Math.min(from + 1, rooms.length - 1);
    const tangent = lerp(rooms[from].coverTangent(aspect), rooms[to].coverTangent(aspect), state.room - from);
    camera.fov = MathUtils.radToDeg(2 * Math.atan(tangent * MARGIN));
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    if (reducedMotion) {
      camera.position.copy(spots[Math.round(state.room)]);
      return;
    }
    const swayX = pointer.x * 0.05 + Math.sin(time * 0.35) * 0.018;
    const swayY = -pointer.y * 0.03 + Math.sin(time * 0.27 + 1) * 0.01;
    camera.position.set(state.x + swayX, state.y + swayY, state.z);
    camera.rotation.set(degToRad(state.pitch - swayY * 16), degToRad(-state.yaw + swayX * 16), 0, 'YXZ');
  }

  function light(time) {
    facade.uniforms.uTint.value.lerpVectors(DAY, DUSK.tint, state.dusk);
    facade.uniforms.uContrast.value = lerp(1.04, DUSK.contrast, state.dusk);
    facade.uniforms.uSpill.value = state.door;
    lobby.uniforms.uFade.value = state.fadeLobby;
    corridor.uniforms.uFade.value = state.fadeCorridor;
    corridor.uniforms.uGain.value = state.dim;
    // satu kedipan kecil sebelum lampu benar-benar stabil
    const settling = state.power > 0.02 && state.power < 0.45 && !reducedMotion;
    counter.uniforms.uPower.value = settling ? state.power * (0.72 + 0.28 * Math.sign(Math.sin(time * 31))) : state.power;
  }

  function cull() {
    const behindDoor = reducedMotion ? state.room >= 1 : camera.position.z < doors.center.z + 0.02;
    facade.mesh.visible = !behindDoor;
    doors.group.visible = !behindDoor;
    lobby.mesh.visible = state.door > 0 && state.fadeLobby < 1.2;
    corridor.mesh.visible = state.fadeLobby > -0.3 && state.fadeCorridor < 1.2;
    counter.mesh.visible = state.fadeCorridor > -0.3;
  }

  return {
    scene,
    camera,
    resize: (size) => { aspect = size.aspect; },
    update({ progress, time, pointer }) {
      seek(progress);
      doors.setOpen(state.door);
      placeCamera(time, pointer);
      light(time);
      cull();
    },
  };
}
