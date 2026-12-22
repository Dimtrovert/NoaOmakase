import { STEPS } from '../content/steps.js';
import { clamp, mapRange } from '../lib/math.js';
import { HERO_OUT, SCRIPT_END, STEP_STARTS, stepAt } from '../three/nigiri/script.js';

const DONE_AT = 0.72; // bagian langkah saat centangnya muncul

function createStep({ kanji }, index) {
  const item = document.createElement('li');
  item.className = 'step';
  item.innerHTML = `
    <span class="step__number" aria-hidden="true">0${index + 1}</span>
    <span class="step__kanji" lang="ja" aria-hidden="true">${kanji}</span>
    <h3 class="step__title display"></h3>
    <p class="step__line"></p>`;
  return item;
}

function createTicketLine({ kanji, term }) {
  const item = document.createElement('li');
  item.innerHTML = `<b>${term}</b><span lang="ja">${kanji}</span>`;
  return item;
}

/** Teks hero dan enam langkah, digerakkan oleh kemajuan scroll yang sama dengan kamera 3D. */
export function setupNigiri({ i18n }) {
  const hero = document.querySelector('[data-hero]');
  const shown = document.querySelector('[data-hero-shown]');
  const craft = document.querySelector('[data-craft]');
  const count = document.querySelector('[data-craft-count]');
  const steps = STEPS.map(createStep);
  const ticket = STEPS.map(createTicketLine);
  const dashes = STEPS.map(() => document.createElement('i'));
  document.querySelector('[data-craft-steps]').append(...steps);
  document.querySelector('[data-craft-ticket]').append(...ticket);
  document.querySelector('[data-craft-dashes]').append(...dashes);

  i18n.onChange(() => steps.forEach((item, i) => {
    item.querySelector('.step__title').innerHTML = i18n.pick(STEPS[i].title);
    item.querySelector('.step__line').textContent = i18n.pick(STEPS[i].line);
  }));

  function update(progress) {
    const beat = progress * SCRIPT_END;
    const gone = clamp(beat / HERO_OUT);
    const inside = mapRange(beat, STEP_STARTS[0] - 0.35, STEP_STARTS[0], 0, 1);
    [hero, shown].forEach((node) => {
      node.style.setProperty('--gone', gone.toFixed(3));
      node.classList.toggle('is-gone', gone === 1);
    });
    craft.style.setProperty('--in', inside.toFixed(3));
    craft.classList.toggle('is-gone', inside === 0);

    const current = stepAt(beat);
    const ends = [...STEP_STARTS.slice(1), SCRIPT_END];
    let done = 0;
    STEPS.forEach((_, i) => {
      const local = mapRange(beat, STEP_STARTS[i], ends[i], 0, 1);
      const finished = local >= DONE_AT;
      done += finished ? 1 : 0;
      steps[i].classList.toggle('is-active', i === current);
      steps[i].classList.toggle('is-past', i < current);
      ticket[i].classList.toggle('is-now', i === current);
      ticket[i].classList.toggle('is-done', finished);
      dashes[i].style.setProperty('--fill', local.toFixed(3));
    });
    count.textContent = String(done);
  }
  update(0);
  return { section: document.querySelector('[data-chapter="nigiri"]'), onProgress: update };
}
