import { STOPS, WALK_END } from '../three/house/walk.js';

/** Teks tiap perhentian muncul saat kamera sampai di ruangannya. */
export function setupHouse() {
  const section = document.querySelector('[data-chapter="house"]');
  const stops = [...section.querySelectorAll('[data-walk-stop]')];
  function update(progress) {
    const beat = progress * WALK_END;
    stops.forEach((stop, i) => {
      stop.classList.toggle('is-active', beat >= STOPS[i].from && beat <= STOPS[i].to);
      stop.classList.toggle('is-past', beat > STOPS[i].to);
    });
    section.dataset.room = String(STOPS.findLastIndex(({ from }) => beat >= from));
  }
  update(0);
  return { section, onProgress: update };
}
