import { clamp } from '../../lib/math.js';
import { createRelief } from '../relief/relief.js';
import { poseDish } from './poses.js';
import { createSteam } from './steam.js';

const TILT = 0.12;

/** Semua hidangan malam ini sebagai foto berkedalaman; yang hangat mengepulkan uap. */
export function loadPlates(dishes, { depths, base, renderer }) {
  return Promise.all(dishes.map(async (dish, i) => {
    const relief = await createRelief({ entry: depths[dish.relief], base, renderer, relief: 0.34 });
    const steam = dish.hot ? createSteam(i * 3.7) : null;
    if (steam) relief.group.add(steam.mesh);
    relief.uniforms.uShade.value = 0.5;
    relief.uniforms.uShine.value = 0.24;
    return { ...relief, steam };
  }));
}

/** Menata satu hidangan di atas konter, selalu menghadap kamera. */
export function placePlate({ group, surface, shadow, uniforms, shadowUniforms, steam }, dish, { beat, time, pointer, camera, reducedMotion }) {
  const pose = poseDish(dish, beat, { calm: reducedMotion });
  group.visible = pose.opacity > 0.002;
  if (!group.visible) return;
  const calm = reducedMotion ? 0 : 1;
  group.position.set(pose.x, pose.scale * 0.24, pose.z);
  group.quaternion.copy(camera.quaternion);
  group.scale.setScalar(pose.scale);
  surface.rotation.set(
    pointer.y * TILT * 0.6 * calm,
    (pointer.x * TILT + Math.sin(time * 0.4 + dish.course) * 0.035) * calm - pose.turn * 0.5,
    pose.turn * 0.45,
  );
  shadow.rotation.z = surface.rotation.z;
  shadow.position.set(0.006, -0.055, -0.22);
  uniforms.uOpacity.value = pose.opacity;
  uniforms.uDim.value = pose.dim;
  uniforms.uLight.value.set(-0.35 + pointer.x * 0.6 + Math.sin(time * 0.4) * 0.25 * calm, 0.85, 0.5);
  shadowUniforms.uOpacity.value = 0.78 * clamp(pose.opacity);
  if (!steam) return;
  steam.uniforms.uTime.value = time * calm;
  steam.uniforms.uOpacity.value = pose.opacity * (1 - Math.abs(pose.turn));
}
