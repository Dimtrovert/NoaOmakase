import { Color, MathUtils, PerspectiveCamera, Scene } from 'three';
import { COURSES } from '../../content/courses.js';
import { isWide } from '../../lib/layout.js';
import { lerp, smoothstep } from '../../lib/math.js';
import { loadReliefDepths } from '../relief/data.js';
import { FOV, frameTable } from './framing.js';
import { createMarble } from './marble.js';
import { createOpening } from './opening.js';
import { loadPlates, placePlate } from './plates.js';
import { EVENING_END, cardLift, cardSlide, finaleAmount, listDishes, openingAmount } from './poses.js';

const { degToRad } = MathUtils;
const CLOSE = { pitch: 37, lookZ: 0.05 };
const FAR = { pitch: 43, lookZ: -1.1 };
const OPENING_POWER = 0.45; // selama foto pembuka, konter 3D di sebelahnya diredupkan
const FREE_AT = 0.35; // di titik terbang ini kartu sudah seluruhnya keluar dari serbet

function placeCamera(camera, size, beat, pointer) {
  const far = finaleAmount(beat);
  const { distance, shiftX, shiftY } = frameTable(size, far);
  const pitch = degToRad(lerp(CLOSE.pitch, FAR.pitch, far) - pointer.y * 1.4);
  const swing = degToRad(pointer.x * 2.4);
  const lookZ = lerp(CLOSE.lookZ, FAR.lookZ, far);
  const flat = distance * Math.cos(pitch);
  camera.position.set(Math.sin(swing) * flat, Math.sin(pitch) * distance, lookZ + Math.cos(swing) * flat);
  camera.lookAt(0, 0, lookZ);
  camera.aspect = size.aspect;
  camera.setViewOffset(size.width, size.height, -shiftX * size.width, shiftY * size.height, size.width, size.height);
  camera.updateMatrixWorld();
}

/** `card` = kartu menu di halaman (lihat sections/card-flight.js); adegan ini yang menggerakkannya keluar dari serbet. */
export async function createEveningChapter({ renderer, quality, reducedMotion, card }) {
  const base = import.meta.env.BASE_URL;
  const [depths, opening] = await Promise.all([loadReliefDepths(base), createOpening({ base, renderer, quality, reducedMotion })]);
  const layouts = { wide: listDishes(COURSES, 'wide'), tall: listDishes(COURSES, 'tall') };
  const plates = await loadPlates(layouts.wide, { depths, base, renderer });
  const marble = createMarble();
  const scene = new Scene();
  scene.background = new Color('#0b0706');
  scene.add(marble.mesh, ...plates.map((plate) => plate.group));
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 80);
  const size = { width: 1, height: 1, aspect: 1, cardLeft: 1 };

  /** Di ponsel kartu baru disodorkan di akhir malam, jadi tidak ikut terbang. */
  function flyCard(beat) {
    if (reducedMotion || !isWide(size.aspect)) return;
    const slide = cardSlide(beat);
    const lift = cardLift(beat);
    const { corners, hidden } = opening.cardOnScreen(slide, card.ratio());
    card.place({ corners, hidden: hidden * (1 - smoothstep(0, FREE_AT, lift)), slide, lift });
  }

  function lightMarble(beat) {
    const { uPower, uPool, uFocus } = marble.uniforms;
    uPower.value = lerp(1, OPENING_POWER, openingAmount(beat));
    uPool.value = lerp(1, 0.32, finaleAmount(beat));
    uFocus.value.set(0, lerp(0, -1, finaleAmount(beat)));
  }

  return {
    scene,
    camera,
    overlay: opening,
    resize(next) {
      card.measure(next);
      Object.assign(size, next, { cardLeft: card.edge() });
      opening.resize(next);
    },
    update({ progress, time, pointer }) {
      const beat = progress * EVENING_END;
      const dishes = isWide(size.aspect) ? layouts.wide : layouts.tall;
      opening.update({ beat, pointer });
      flyCard(beat);
      placeCamera(camera, size, beat, pointer);
      lightMarble(beat);
      plates.forEach((plate, i) => placePlate(plate, dishes[i], { beat, time, pointer, camera, reducedMotion }));
    },
  };
}
