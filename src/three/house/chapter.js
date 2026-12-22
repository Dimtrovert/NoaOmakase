import { MathUtils, PerspectiveCamera, Scene, Vector3 } from 'three';
import { lerp } from '../../lib/math.js';
import { createDoors } from './doors.js';
import { portalDistance } from './portal.js';
import { chainRooms, createRoomLoader, fitRooms, loadRooms } from './rooms.js';
import { createWalk } from './walk.js';

const { degToRad } = MathUtils;
const MARGIN = 0.94; // sisakan tepi foto untuk gerak kecil kamera
const DUSK = { tint: new Vector3(0.5, 0.46, 0.55), contrast: 1.3 };
const DAY = { tint: new Vector3(0.94, 0.9, 0.85), contrast: 1.04 };

function light({ facade, lobby, corridor, counter }, state, { time, calm }) {
  facade.uniforms.uTint.value.lerpVectors(DAY.tint, DUSK.tint, state.dusk);
  facade.uniforms.uContrast.value = lerp(DAY.contrast, DUSK.contrast, state.dusk);
  facade.uniforms.uSpill.value = state.door;
  lobby.uniforms.uFade.value = state.fadeLobby;
  corridor.uniforms.uFade.value = state.fadeCorridor;
  corridor.uniforms.uGain.value = state.dim;
  // satu kedipan kecil sebelum lampu benar-benar stabil
  const settling = state.power > 0.02 && state.power < 0.45 && !calm;
  counter.uniforms.uPower.value = settling ? state.power * (0.72 + 0.28 * Math.sign(Math.sin(time * 31))) : state.power;
}

/** Dilihat dari halaman, lobi dibingkai bukaan pintu (lihat portal.js); `home` = tempat lobi yang sebenarnya. */
function frameLobby(lobby, home, { doors, camera, aspect }) {
  const behind = camera.position.z - home.z;
  const tall = Math.tan(degToRad(camera.fov / 2));
  const apart = portalDistance({
    ahead: camera.position.z - doors.center.z,
    opening: {
      wide: doors.opening.wide + Math.abs(doors.center.x - camera.position.x),
      tall: doors.opening.tall + Math.abs(doors.center.y - camera.position.y),
    },
    view: { tall, wide: tall * aspect },
    photo: lobby.reach,
    nearest: lobby.nearest,
  });
  lobby.mesh.position.lerpVectors(camera.position, home, behind > apart ? apart / behind : 1);
}

/** Ruangan yang pasti tertutup tidak digambar. */
function cull({ facade, lobby, corridor, counter }, state, { doors, behindDoor }) {
  facade.mesh.visible = !behindDoor;
  doors.group.visible = !behindDoor;
  lobby.mesh.visible = state.door > 0 && state.fadeLobby < 1.2;
  corridor.mesh.visible = state.fadeLobby > -0.3 && state.fadeCorridor < 1.2;
  counter.mesh.visible = state.fadeCorridor > -0.3;
}

/** Kamera dalam ruangan ke-`room` (boleh pecahan: di antara dua ruangan). */
function aimCamera(camera, stops, { room, aspect }) {
  const from = Math.min(Math.floor(room), stops.length - 1);
  const to = Math.min(from + 1, stops.length - 1);
  const between = (pick) => lerp(pick(stops[from]), pick(stops[to]), room - from);
  camera.fov = MathUtils.radToDeg(2 * Math.atan(between((stop) => stop.coverTangent(aspect)) * MARGIN));
  camera.setViewOffset(aspect, 1, 0, between((stop) => stop.lift ?? 0), aspect, 1);
}

export async function createHouseChapter({ renderer, quality, reducedMotion: calm, size }) {
  const base = import.meta.env.BASE_URL;
  const loadRoom = createRoomLoader({ base, renderer, modest: quality.modest });
  const rooms = await loadRooms(loadRoom, size.aspect);
  const doors = await createDoors({ facade: rooms.facade, base, renderer });
  const stops = [rooms.facade, rooms.lobby, rooms.corridor, rooms.counter];
  const scene = new Scene();
  scene.add(...stops.map((room) => room.mesh), doors.group);
  const camera = new PerspectiveCamera(40, 1, 0.02, 60);
  let aspect = 1;
  let walk; // { state, seek, spots }

  /** Letak ruangan bergantung pada foto yang sedang dipakai, jadi disusun ulang setiap fotonya berganti. */
  function arrange() {
    const anchors = chainRooms(rooms, doors.center);
    walk = { ...createWalk({ anchors, calm }), spots: [new Vector3(), anchors.lobby, anchors.corridor, anchors.counter] };
  }
  arrange();

  function placeCamera(time, pointer) {
    const { state, spots } = walk;
    aimCamera(camera, stops, { room: state.room, aspect });
    if (calm) {
      camera.position.copy(spots[Math.round(state.room)]);
      return;
    }
    const swayX = pointer.x * 0.05 + Math.sin(time * 0.35) * 0.018;
    const swayY = -pointer.y * 0.03 + Math.sin(time * 0.27 + 1) * 0.01;
    camera.position.set(state.x + swayX, state.y + swayY, state.z);
    camera.rotation.set(degToRad(state.pitch - swayY * 16), degToRad(-state.yaw + swayX * 16), 0, 'YXZ');
  }

  return {
    scene,
    camera,
    resize(next) {
      aspect = next.aspect;
      fitRooms(rooms, aspect, arrange);
    },
    update({ progress, time, pointer }) {
      const { state, seek, spots } = walk;
      seek(progress);
      doors.setOpen(state.door);
      placeCamera(time, pointer);
      rooms.facade.part(-camera.position.z);
      frameLobby(rooms.lobby, spots[1], { doors, camera, aspect });
      light(rooms, state, { time, calm });
      cull(rooms, state, { doors, behindDoor: calm ? state.room >= 1 : camera.position.z < doors.center.z + 0.02 });
    },
  };
}
