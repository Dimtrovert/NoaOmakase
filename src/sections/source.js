import gsap from 'gsap';
import { UNI_BOXES } from '../content/messages.js';
import { mapRange } from '../lib/math.js';
import { ARRIVAL_END, COPY_OUT, COUNT_UP, CUTS_IN, CUTS_OUT, MACRO_IN } from '../three/source/script.js';
import { addTilt } from './tilt.js';

const CUT_SECONDS = 0.28;
const WHOLE_FISH_KG = 155.6;
const WIDE_SCREEN = '(min-aspect-ratio: 11/10)';

/** Balok tuna: teks, penunjuk potongan, dan hitungan berat mengikuti kemajuan scroll. */
export function setupArrival({ i18n }) {
  const arrival = document.querySelector('[data-arrival]');
  const cuts = [...arrival.querySelectorAll('.cut')];
  const weight = arrival.querySelector('[data-weight]');
  const formats = { en: new Intl.NumberFormat('en', { minimumFractionDigits: 1 }), id: new Intl.NumberFormat('id', { minimumFractionDigits: 1 }) };
  let shownKg = WHOLE_FISH_KG;

  const writeWeight = () => { weight.textContent = formats[i18n.language].format(shownKg); };
  i18n.onChange(writeWeight);

  function update(progress) {
    const beat = progress * ARRIVAL_END;
    const out = mapRange(beat, ...CUTS_OUT, 1, 0);
    const macro = mapRange(beat, ...MACRO_IN, 0, 1);
    arrival.style.setProperty('--copy', mapRange(beat, ...COPY_OUT, 1, 0).toFixed(3));
    arrival.style.setProperty('--weight', mapRange(beat, COUNT_UP[0], COUNT_UP[0] + 0.3, 0, 1).toFixed(3));
    cuts.forEach((cut, i) => {
      cut.style.setProperty('--line', (mapRange(beat, CUTS_IN[i], CUTS_IN[i] + CUT_SECONDS, 0, 1) * out).toFixed(3));
    });
    const tone = macro > 0.4 ? 'dark' : 'light';
    if (arrival.dataset.tone !== tone) {
      arrival.dataset.tone = tone;
      window.dispatchEvent(new CustomEvent('noa:tone'));
    }
    const kg = Math.round(mapRange(beat, ...COUNT_UP, 0, 1) ** 0.6 * WHOLE_FISH_KG * 10) / 10;
    if (kg === shownKg) return;
    shownKg = kg;
    writeWeight();
  }

  /** Label potongan menempel pada titiknya di ikan 3D; `fishHeight` (piksel) menentukan panjang garis sampai ke luar ikan. */
  const placeLabels = (points, fishHeight) => {
    arrival.style.setProperty('--fish', `${Math.round(fishHeight)}px`);
    cuts.forEach((cut, i) => { cut.style.translate = `${points[i].x.toFixed(1)}px ${points[i].y.toFixed(1)}px`; });
  };
  return { section: arrival, onProgress: update, placeLabels };
}

function createBox({ photo }) {
  const item = document.createElement('li');
  item.className = 'box';
  item.innerHTML = `<img src="./img/photo/${photo}-sm.webp" srcset="./img/photo/${photo}-sm.webp 640w, ./img/photo/${photo}.webp 900w"
    sizes="(min-aspect-ratio: 11/10) 24rem, 72vw" width="640" height="800" alt="" loading="lazy" decoding="async">`;
  return item;
}

/** Deretan kotak uni bergeser menyamping selama halaman digulir; di ponsel digeser dengan jari. */
export function setupUni({ i18n, reducedMotion }) {
  const section = document.querySelector('[data-uni]');
  const row = section.querySelector('[data-uni-boxes]');
  const boxes = UNI_BOXES.map(createBox);
  row.append(...boxes);
  i18n.onChange(() => boxes.forEach((box, i) => { box.querySelector('img').alt = i18n.pick(UNI_BOXES[i].alt); }));
  if (reducedMotion) return;

  addTilt([...row.children]);
  gsap.matchMedia().add(WIDE_SCREEN, () => {
    gsap.fromTo(row, { x: 0 }, {
      x: () => -(row.scrollWidth - row.clientWidth),
      ease: 'none',
      scrollTrigger: { trigger: section, start: 'top 42%', end: 'bottom 62%', scrub: true, invalidateOnRefresh: true },
    });
  });
}
