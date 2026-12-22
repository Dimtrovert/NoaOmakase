import { Color, MathUtils, PerspectiveCamera, Scene } from 'three';
import { COURSES } from '../../content/courses.js';
import { clamp, lerp } from '../../lib/math.js';
import { loadReliefDepths } from '../relief/data.js';
import { createRelief } from '../relief/relief.js';
import { FOV, frameTable, WIDE_FROM } from './framing.js';
import { createMarble } from './marble.js';
import { EVENING_END, finaleAmount, listDishes, poseDish } from './poses.js';
import { createSteam } from './steam.js';

const { degToRad } = MathUtils;
const CLOSE = { pitch: 37, lookZ: 0.05 };
const FAR = { pitch: 43, lookZ: -1.1 };
const TILT = 0.12;

/** `cardEdge()` = tepi kiri kartu menu, sebagai bagian lebar layar. */
export async function createEveningChapter({ renderer, reducedMotion, cardEdge }) {
  const base = import.meta.env.BASE_URL;
  const depths = await loadReliefDepths(base);
  const layouts = { wide: listDishes(COURSES, 'wide'), tall: listDishes(COURSES, 'tall') };
  const plates = await Promise.all(layouts.wide.map(async (dish, i) => {
    const relief = await createRelief({ entry: depths[dish.relief], base, renderer, relief: 0.34 });
    const steam = dish.hot ? createSteam(i * 3.7) : null;
    if (steam) relief.group.add(steam.mesh);
    relief.uniforms.uShade.value = 0.5;
    relief.uniforms.uShine.value = 0.24;
    return { ...relief, steam };
  }));

  const scene = new Scene();
  scene.background = new Color('#0b0706');
  const marble = createMarble();
  scene.add(marble.mesh, ...plates.map((plate) => plate.group));
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 80);
  const size = { width: 1, height: 1, aspect: 1, cardLeft: 1 };

  function placeCamera(beat, pointer) {
    const far = finaleAmount(beat);
    const { distance, shiftX, shiftY } = frameTable(size, far);
    const pitch = degToRad(lerp(CLOSE.pitch, FAR.pitch, far) - pointer.y * 1.4);
    const swing = degToRad(pointer.x * 2.4);
    const lookZ = lerp(CLOSE.lookZ, FAR.lookZ, far);
    camera.position.set(Math.sin(swing) * distance * Math.cos(pitch), Math.sin(pitch) * distance, lookZ + Math.cos(swing) * distance * Math.cos(pitch));
    camera.lookAt(0, 0, lookZ);
    camera.aspect = size.aspect;
    camera.setViewOffset(size.width, size.height, -shiftX * size.width, shiftY * size.height, size.width, size.height);
    camera.updateMatrixWorld();
  }

  function placePlate(plate, dish, beat, time, pointer) {
    const pose = poseDish(dish, beat, { calm: reducedMotion });
    plate.group.visible = pose.opacity > 0.002;
    if (!plate.group.visible) return;
    const calm = reducedMotion ? 0 : 1;
    plate.group.position.set(pose.x, pose.scale * 0.24, pose.z);
    plate.group.quaternion.copy(camera.quaternion);
    plate.group.scale.setScalar(pose.scale);
    plate.surface.rotation.set(pointer.y * TILT * 0.6 * calm, (pointer.x * TILT + Math.sin(time * 0.4 + dish.course) * 0.035) * calm - pose.turn * 0.5, pose.turn * 0.45);
    plate.shadow.rotation.z = plate.surface.rotation.z;
    plate.shadow.position.set(0.006, -0.055, -0.22);
    plate.uniforms.uOpacity.value = pose.opacity;
    plate.uniforms.uDim.value = pose.dim;
    plate.uniforms.uLight.value.set(-0.35 + pointer.x * 0.6 + Math.sin(time * 0.4) * 0.25 * calm, 0.85, 0.5);
    plate.shadowUniforms.uOpacity.value = 0.78 * clamp(pose.opacity);
    if (!plate.steam) return;
    plate.steam.uniforms.uTime.value = time * calm;
    plate.steam.uniforms.uOpacity.value = pose.opacity * (1 - Math.abs(pose.turn));
  }

  return {
    scene,
    camera,
    resize: (next) => Object.assign(size, next, { cardLeft: cardEdge() }),
    update({ progress, time, pointer }) {
      const beat = progress * EVENING_END;
      const dishes = size.aspect > WIDE_FROM ? layouts.wide : layouts.tall;
      placeCamera(beat, pointer);
      marble.uniforms.uPool.value = lerp(1, 0.32, finaleAmount(beat));
      marble.uniforms.uFocus.value.set(0, lerp(0, -1, finaleAmount(beat)));
      plates.forEach((plate, i) => placePlate(plate, dishes[i], beat, time, pointer));
    },
  };
}
