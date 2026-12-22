import { PIECES } from '../content/pieces.js';
import { clamp } from '../lib/math.js';
import { assetUrl } from '../lib/url.js';

const TURN_PER_PIXEL = 0.0065;
const MAX_TURN = 0.72;
const SWIPE_PIXELS = 70;
const NEXT_KEYS = ['ArrowDown', 'ArrowRight'];
const PREVIOUS_KEYS = ['ArrowUp', 'ArrowLeft'];

function createTab({ name, key }, index) {
  const tab = document.createElement('button');
  tab.type = 'button';
  tab.role = 'tab';
  tab.className = 'pieces__name display';
  tab.id = `piece-${key}`;
  tab.dataset.index = index;
  tab.setAttribute('aria-controls', 'piece-panel');
  tab.textContent = name;
  return tab;
}

/** Pilihan lewat klik, panah keyboard, dan tombol maju mundur. */
function setupChoice(root, list, state, show) {
  list.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-index]');
    if (tab) show(Number(tab.dataset.index));
  });
  list.addEventListener('keydown', (event) => {
    const step = NEXT_KEYS.includes(event.key) ? 1 : PREVIOUS_KEYS.includes(event.key) ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    show(state.index + step, { focus: true });
  });
  root.querySelectorAll('[data-pieces-step]').forEach((button) => {
    button.addEventListener('click', () => show(state.index + Number(button.dataset.piecesStep)));
  });
}

/** Letak teks di layar, supaya nigiri tidak menimpanya. Berubah bersama ukuran layar, bahasa, dan huruf yang baru selesai dimuat. */
function watchArea(state, { root, list, panel }) {
  const read = () => { state.area = { textTop: panel.offsetTop, listBottom: list.offsetTop + list.offsetHeight }; };
  const observer = new ResizeObserver(read);
  [root, list, panel].forEach((node) => observer.observe(node));
  read();
}

/** Daftar nigiri: klik, panah keyboard, atau geser. `state` dibaca bab 3D. */
export function setupPieces({ i18n }) {
  const section = document.querySelector('[data-chapter="pieces"]');
  const root = section.querySelector('[data-pieces]');
  const list = root.querySelector('[data-pieces-list]');
  const panel = root.querySelector('[data-pieces-detail]');
  const meaning = root.querySelector('[data-piece-meaning]');
  const line = root.querySelector('[data-piece-line]');
  const state = { index: 0, turn: 0, area: null };
  const tabs = PIECES.map(createTab);
  list.append(...tabs);

  function centerTab(behavior) {
    const tab = tabs[state.index];
    list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior });
  }

  function render() {
    const piece = PIECES[state.index];
    section.dataset.tone = piece.ink === 'dark' ? 'light' : 'dark';
    section.style.setProperty('--ground', piece.ground);
    section.style.setProperty('--photo', `url("${assetUrl(`img/cut/${piece.relief}.webp`)}")`);
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === state.index));
      tab.tabIndex = i === state.index ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', tabs[state.index].id);
    meaning.textContent = i18n.pick(piece.meaning);
    line.textContent = i18n.pick(piece.line);
    window.dispatchEvent(new CustomEvent('noa:tone'));
  }

  function show(index, { focus = false } = {}) {
    state.index = (index + PIECES.length) % PIECES.length;
    state.turn = 0;
    render();
    if (focus) tabs[state.index].focus({ preventScroll: true });
    centerTab('smooth');
    panel.classList.remove('is-fresh');
    requestAnimationFrame(() => panel.classList.add('is-fresh'));
  }

  setupChoice(root, list, state, show);
  setupDrag(root, state, show);
  watchArea(state, { root, list, panel });
  i18n.onChange(() => { render(); centerTab('auto'); });
  document.fonts.ready.then(() => centerTab('auto'));
  return { section, state };
}

/** Seret untuk memutar potongan; geser cepat di layar sentuh untuk pindah potongan. */
function setupDrag(root, state, show) {
  let start = null;
  root.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button')) return;
    start = { x: event.clientX, id: event.pointerId };
    root.setPointerCapture(event.pointerId);
    root.classList.add('is-dragging');
  });
  root.addEventListener('pointermove', (event) => {
    if (start?.id !== event.pointerId) return;
    state.turn = clamp((event.clientX - start.x) * TURN_PER_PIXEL, -MAX_TURN, MAX_TURN);
  });
  const release = (event) => {
    if (start?.id !== event.pointerId) return;
    const moved = event.clientX - start.x;
    if (event.type === 'pointerup' && event.pointerType === 'touch' && Math.abs(moved) > SWIPE_PIXELS) show(state.index - Math.sign(moved));
    state.turn = 0;
    start = null;
    root.classList.remove('is-dragging');
  };
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);
}
