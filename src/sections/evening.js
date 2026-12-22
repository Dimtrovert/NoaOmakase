import { COURSES } from '../content/courses.js';
import { clamp } from '../lib/math.js';
import { assetUrl } from '../lib/url.js';
import { EVENING_END, cardLift, courseAt, courseFill, startOf } from '../three/evening/poses.js';
import { createCardFlight } from './card-flight.js';

const TICK_AT = 0.45; // bagian babak saat hidangan dilingkari di kartu
const CARD_READY_AT = 0.5; // setelah semua hidangan kembali ke meja
const RING = '<svg class="paper__ring" viewBox="0 0 56 34" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M8 20C6 10 18 4 31 5s20 7 17 15-15 11-26 9S6 21 13 12"/></svg>';

function createCourse({ kanji, term }) {
  const item = document.createElement('li');
  item.className = 'course';
  item.innerHTML = `
    <p class="course__term"><span lang="ja" aria-hidden="true">${kanji}</span> ${term} <i></i></p>
    <h3 class="course__title display"></h3>
    <p class="course__line"></p>`;
  return item;
}

function createCardRow({ kanji, term, card }) {
  const item = document.createElement('li');
  item.innerHTML = `
    <span class="paper__course"><b lang="ja" aria-hidden="true">${kanji}${RING}</b><small>${term}</small></span>
    <span class="paper__dishes">${card.map(() => '<span></span>').join('')}</span>`;
  return item;
}

/** Mengisi judul, keterangan, dan baris kartu dengan bahasa yang dipilih. */
function translate(i18n, courses, rows) {
  COURSES.forEach((course, i) => {
    courses[i].querySelector('i').textContent = i18n.pick(course.meaning);
    courses[i].querySelector('.course__title').innerHTML = i18n.pick(course.title);
    courses[i].querySelector('.course__line').textContent = i18n.pick(course.line);
    rows[i].querySelectorAll('.paper__dishes span').forEach((slot, n) => { slot.textContent = i18n.pick(course.card[n]); });
  });
}

/** Satu malam, babak demi babak: teks kiri, hidangan 3D di tengah, kartu menu yang terisi di kanan. */
export function setupEvening({ i18n }) {
  const section = document.querySelector('[data-chapter="evening"]');
  const list = section.querySelector('[data-courses]');
  const intro = section.querySelector('[data-evening-intro]');
  const finale = section.querySelector('[data-evening-finale]');
  const paper = section.querySelector('[data-paper]');
  const courses = COURSES.map(createCourse);
  const rows = COURSES.map(createCardRow);
  const dashes = COURSES.map(() => document.createElement('i'));
  list.append(...courses);
  section.querySelector('[data-paper-list]').append(...rows);
  section.querySelector('[data-course-dashes]').append(...dashes);

  i18n.onChange(() => translate(i18n, courses, rows));

  /** Dipakai still.css bila adegan 3D tidak tersedia. */
  function showPhoto(relief) {
    if (section.dataset.photo === relief) return;
    section.dataset.photo = relief;
    section.style.setProperty('--photo', `url("${assetUrl(`img/cut/${relief}.webp`)}")`);
  }

  function update(progress) {
    const beat = progress * EVENING_END;
    const current = courseAt(beat);
    const pages = [intro, ...courses, finale];
    pages.forEach((page, i) => {
      page.classList.toggle('is-active', i === current + 1);
      page.classList.toggle('is-past', i < current + 1);
    });
    rows.forEach((row, i) => {
      row.classList.toggle('is-served', beat >= startOf(i) + TICK_AT);
      row.classList.toggle('is-now', i === current);
    });
    dashes.forEach((dash, i) => dash.style.setProperty('--fill', courseFill(i, beat).toFixed(3)));
    const shown = cardLift(beat);
    paper.style.setProperty('--shown', shown.toFixed(3));
    paper.classList.toggle('is-away', shown <= 0); // tombolnya tidak boleh terjangkau Tab selagi tak terlihat
    paper.classList.toggle('is-set', beat >= startOf(COURSES.length) + CARD_READY_AT);
    section.classList.toggle('is-opening', current < 0);
    section.classList.toggle('is-finale', current === COURSES.length);
    showPhoto(COURSES[clamp(current, 0, COURSES.length - 1)].dishes[0].relief);
  }
  update(0);
  section.classList.remove('is-opening'); // foto pembukanya baru diunduh saat bab ini mulai terlihat, bukan sejak halaman dibuka
  return { section, onProgress: update, card: createCardFlight(paper) };
}
