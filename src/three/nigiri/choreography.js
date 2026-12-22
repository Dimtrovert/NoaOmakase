import gsap from 'gsap';
import { SCRIPT_END, STEP_STARTS } from './script.js';

/**
 * Keadaan panggung. Kamera ditulis sebagai orbit: azimuth & elevation dalam derajat,
 * distance dalam cm, look = titik yang dilihat. shift = geser subjek ke kanan (bagian lebar layar).
 */
const HERO = {
  azimuth: -15, elevation: 10, distance: 25.2, lookX: 0, lookY: 1.25, lookZ: 0, fov: 20, shift: 0.185,
  gather: 1, lift: 0, drape: 1, glaze: 1.2, tilt: 0, spin: 0,
  wasabi: 9, wasabiSize: 0, squash: 0, brush: -0.35, brushIn: 0, sweep: 0, glowTurn: 0,
};

export function createChoreography() {
  const state = { ...HERO };
  const [shari, wasabi, neta, nigiri, nikiri, dozo] = STEP_STARTS;
  const line = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
  const move = (at, duration, values, ease) => line.to(state, { ...values, duration, ...(ease && { ease }) }, at);

  // hero: nigiri terurai, irisan ikan terangkat keluar dari cahaya
  move(0.12, 1.1, { lift: 17, tilt: 24 }, 'power2.in');
  move(0.12, 0.7, { drape: 0 }, 'power1.inOut');
  move(0.3, 1.05, { gather: 0 }, 'power1.inOut');
  move(0, 1.35, { azimuth: 14, elevation: 13, distance: 27, lookY: 3, fov: 25, shift: 0.157 }, 'sine.inOut');
  line.set(state, { glaze: 0 }, 1.25);

  // 01 shari: awan butir berputar lalu berkumpul
  move(shari + 0.05, 1.0, { gather: 1 }, 'none');
  move(shari, 1.25, { azimuth: 38, elevation: 17, distance: 23.5, lookY: 0.7, fov: 21, shift: 0.097 });

  // 02 wasabi: jatuh, mendarat, sedikit memipih
  line.set(state, { wasabiSize: 1 }, wasabi - 0.05);
  move(wasabi, 0.5, { wasabi: 1.86 }, 'power2.in');
  move(wasabi - 0.15, 0.85, { azimuth: 21, elevation: 33, distance: 18.5, lookY: 0.95, fov: 20.5, shift: 0.097 });

  // 03 neta: irisan melayang masuk, kamera mendekat ke marmernya; ujung kirinya ditatap supaya kolom teks tetap gelap
  move(neta - 0.1, 0.8, { lift: 5.4, tilt: 11, spin: -9 }, 'power3.out');
  move(neta - 0.1, 0.85, { azimuth: -18, elevation: 27, distance: 18.5, lookY: 4.6, lookX: 0.2, fov: 24, shift: 0.111 });
  move(neta + 0.7, 0.45, { azimuth: 6, elevation: 40, distance: 13.2, lookX: -2, lookY: 5.7, shift: 0.185, sweep: 1 }, 'sine.inOut');

  // 04 nigiri: irisan turun, memeluk nasi, ditekan dua kali
  move(nigiri - 0.12, 0.55, { lift: 0, tilt: 0, spin: 0 }, 'power2.in');
  move(nigiri + 0.18, 0.4, { drape: 1 }, 'power2.out');
  move(nigiri - 0.12, 0.8, { azimuth: 24, elevation: 14, distance: 26, lookX: 0, lookY: 0.95, fov: 20, shift: 0.13, sweep: 0 });
  move(nigiri + 0.5, 0.09, { squash: 1 }, 'power1.out');
  move(nigiri + 0.59, 0.12, { squash: 0 }, 'power1.inOut');
  move(nigiri + 0.74, 0.09, { squash: 0.75 }, 'power1.out');
  move(nigiri + 0.83, 0.14, { squash: 0 }, 'power1.inOut');

  // 05 nikiri: satu sapuan kuas dari ujung ke ujung
  move(nikiri - 0.1, 0.45, { azimuth: -24, elevation: 21, distance: 22.5, lookY: 1.4, fov: 21, shift: 0.13 });
  move(nikiri + 0.05, 0.26, { brushIn: 1 }, 'power2.out');
  move(nikiri + 0.3, 0.5, { brush: 1.1, glaze: 1.2 }, 'sine.inOut');
  move(nikiri + 0.8, 0.22, { brushIn: 0 }, 'power2.in');
  line.fromTo(state, { glaze: 0 }, { glaze: 1.2, duration: 0.5, ease: 'sine.inOut', immediateRender: false }, nikiri + 0.3);

  // 06 dozo: kamera turun ke mata tamu
  move(dozo - 0.1, 0.95, { azimuth: 6, elevation: 5.5, distance: 27.5, lookY: 1.0, fov: 18.5, shift: 0.13, glowTurn: 0 });
  line.set({}, {}, SCRIPT_END);

  return { state, seek: (progress) => line.time(progress * SCRIPT_END) };
}
