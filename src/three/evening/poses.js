import { COURSES } from '../../content/courses.js';
import { clamp, lerp, mapRange, smoothstep } from '../../lib/math.js';

/** Satu ketukan = satu babak. Dibuka foto meja dan judul, ditutup meja yang penuh. */
const COURSE_COUNT = COURSES.length;
const UNVEIL = 1.2; // selama ini bagian chef masih terangkat dari atas adegan (lihat evening.css)
const TITLE = 0.95;
const INTRO = UNVEIL + TITLE;
const FINALE = 1.15;
const MELT = [INTRO - 0.5, INTRO + 0.24]; // foto meja baru habis setelah hidangan pertama sampai
export const startOf = (course) => INTRO + course;
export const EVENING_END = startOf(COURSE_COUNT) + FINALE;

const LEAD = 0.2; // hidangan berikutnya sudah berangkat selagi yang lama dibereskan, jadi meja tidak pernah kosong
const ARRIVE = 0.48; // lama hidangan meluncur dari sisi chef
const STAGGER = 0.07;
const LEAVE = [0.78, 1.06];
const GATHER_SECONDS = 0.62;

/** Titik asal: tangan chef di seberang konter. Titik pergi: dibereskan ke sisi kiri. */
const FROM_CHEF = { x: 1.6, z: -6.5 };
const CLEARED = { x: -5.4, z: -1.6 };

/** [x, z, ukuran] di atas konter; kunci = nama relief. Hidangan yang belum diberi letak memakai SPARE. */
const SPARE = { focus: [0, 0, 3.4], finale: [-1.6, 1.7, 1.4] };
const FOCUS = {
  appetizer: [0, 0.75, 3.35], abalone: [0, 0, 3.7], chawanmushi: [0, 0, 3.4], fish: [0, 0, 3.8], somen: [0, 0, 3.7],
  akami: [-1.05, -1.15, 1.9], kinmedai: [0.75, -0.7, 1.9], hotate: [-0.85, 0.45, 1.85], uni: [0.85, 0.95, 1.7],
  montblanc: [-0.8, -0.5, 2.3], matcha: [0.95, 0.65, 2.5],
};
const FINALES = {
  wide: {
    appetizer: [-4.3, -3.6, 2.5], abalone: [-1.7, -3.9, 2.35], chawanmushi: [0.7, -3.7, 2.1], fish: [3.1, -3.9, 2.35],
    akami: [-3.5, -0.9, 1.5], kinmedai: [-1.8, -0.55, 1.5], hotate: [-0.1, -0.9, 1.45], uni: [1.5, -0.55, 1.35], somen: [3.3, -0.9, 2.1],
    montblanc: [0.8, 1.7, 1.5], matcha: [2.45, 1.75, 1.8],
  },
  tall: {
    appetizer: [-1.35, -3.6, 1.65], abalone: [0.35, -3.9, 1.5], chawanmushi: [1.6, -3.1, 1.3],
    fish: [-1.35, -1.6, 1.6], akami: [0.3, -2.0, 1.15], kinmedai: [1.5, -1.45, 1.15],
    hotate: [-1.45, 0.05, 1.1], uni: [-0.2, -0.35, 1.05], somen: [1.3, 0.15, 1.5],
    montblanc: [-0.95, 1.6, 1.15], matcha: [0.6, 1.75, 1.35],
  },
};
const toSpot = ([x, z, size]) => ({ x, z, size });
export const hasOwnSpot = (relief) => [FOCUS, FINALES.wide, FINALES.tall].every((spots) => relief in spots);

export function listDishes(courses, layout) {
  return courses.flatMap(({ dishes }, course) => dishes.map(({ relief, hot = false }, order) => ({
    relief, course, order, hot, focus: toSpot(FOCUS[relief] ?? SPARE.focus), finale: toSpot(FINALES[layout][relief] ?? SPARE.finale),
  })));
}

/** −1 = judul pembuka, lalu nomor babak mulai 0, dan jumlah babak = penutup. */
export const courseAt = (beat) => (beat < INTRO ? -1 : Math.min(COURSE_COUNT, Math.floor(beat - INTRO)));
export const courseFill = (course, beat) => clamp(beat - startOf(course));
export const finaleAmount = (beat) => smoothstep(startOf(COURSE_COUNT) - 0.1, startOf(COURSE_COUNT) + GATHER_SECONDS, beat);

/** Foto meja: 1 = masih penuh, 0 = sudah melebur ke konter. */
export const openingAmount = (beat) => 1 - smoothstep(...MELT, beat);
/** Kamera mendekati kartu menu selama pembuka, 0 sampai 1. */
export const openingApproach = (beat) => smoothstep(0, MELT[1], beat);
/** Kartu menu ditarik keluar dari serbet, 0 sampai 1. */
export const cardSlide = (beat) => smoothstep(INTRO - 0.8, INTRO - 0.35, beat);
/** Lalu terbang ke tempatnya di kanan layar, 0 sampai 1. */
export const cardLift = (beat) => smoothstep(INTRO - 0.5, INTRO + 0.2, beat);

/** Letak satu hidangan pada satu ketukan. Fungsi murni supaya bisa diuji dan digulir mundur. */
export function poseDish(dish, beat, { calm = false } = {}) {
  const local = beat - startOf(dish.course) - dish.order * STAGGER + LEAD;
  const { focus, finale } = dish;
  const gather = calm ? Number(finaleAmount(beat) > 0.5) : finaleAmount(beat);
  if (calm) {
    const inFocus = beat >= startOf(dish.course) && beat < startOf(dish.course + 1);
    const spot = gather ? finale : focus;
    return { x: spot.x, z: spot.z, scale: spot.size, opacity: Number(inFocus || gather === 1), turn: 0, dim: 1 };
  }
  const arrive = 1 - (1 - clamp(local / ARRIVE)) ** 3;
  const leave = smoothstep(...LEAVE, beat - startOf(dish.course));
  const isLast = dish.course === COURSE_COUNT - 1;
  const away = isLast ? 0 : leave;
  const x = lerp(lerp(focus.x + FROM_CHEF.x, focus.x, arrive), focus.x + CLEARED.x, away);
  const z = lerp(lerp(focus.z + FROM_CHEF.z, focus.z, arrive), focus.z + CLEARED.z, away);
  const shown = smoothstep(0, 0.16, local) * (1 - smoothstep(0.35, 0.95, away));
  return {
    x: lerp(x, finale.x, gather),
    z: lerp(z, finale.z, gather),
    scale: lerp(focus.size * lerp(1, 0.86, away), finale.size, gather),
    opacity: Math.max(shown, smoothstep(0.15, 0.6, gather)),
    turn: (1 - arrive) * 0.7 - away * 0.35 * (1 - gather),
    dim: lerp(1, 0.55, mapRange(away, 0, 1, 0, 1) * (1 - gather)),
  };
}
