import { getOpeningStatus } from '../lib/hours.js';
import { STATUS, WEEKDAYS } from '../content/messages.js';

const STATUS_INTERVAL_MS = 30_000;
const TALL_SCREEN = '(max-aspect-ratio: 11/10)';
const MENU_SCREEN = '(max-width: 62rem)'; // sama dengan header.css: di atas ini tombol menu tidak ada

function setupStatus(i18n) {
  const slots = [...document.querySelectorAll('[data-status]')];
  const dot = document.querySelector('.ledge__dot');
  const render = () => {
    const now = new Date();
    const { state, nextWeekday } = getOpeningStatus(now);
    const day = WEEKDAYS[i18n.language][nextWeekday];
    const text = i18n.pick(STATUS[state]).replace('{day}', day);
    slots.forEach((slot) => { slot.textContent = text; });
    dot.dataset.open = String(state === 'open');
  };
  render();
  i18n.onChange(render);
  setInterval(render, STATUS_INTERVAL_MS);
}

function setupLanguage(i18n) {
  const buttons = [...document.querySelectorAll('[data-language]')];
  const mark = (language) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.language === language)));
  buttons.forEach((button) => button.addEventListener('click', () => i18n.choose(button.dataset.language)));
  i18n.onChange(mark);
}

function setupMenu(scroll) {
  const button = document.querySelector('[data-menu-button]');
  const menu = document.querySelector('[data-menu]');
  const behind = [...document.querySelectorAll('main, .footer, .ledge')];
  function toggle(open) {
    if (menu.hidden === !open) return;
    menu.hidden = !open;
    behind.forEach((node) => { node.inert = open; });
    button.setAttribute('aria-expanded', String(open));
    if (open) scroll.pause();
    else scroll.resume();
  }
  button.addEventListener('click', () => toggle(menu.hidden));
  window.addEventListener('noa:navigate', () => toggle(false));
  window.matchMedia(MENU_SCREEN).addEventListener('change', () => toggle(false));
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || menu.hidden) return;
    toggle(false);
    button.focus();
  });
}

/** Latar halaman, dan bilah browser di ponsel, ikut berwarna seperti tepi bagian yang sedang dilihat (--shore di CSS). */
function createShorePainter() {
  const root = document.documentElement;
  const theme = document.querySelector('meta[name="theme-color"]');
  return (area) => {
    const colour = getComputedStyle(area).getPropertyValue('--shore').trim();
    root.style.backgroundColor = colour;
    theme.content = colour;
  };
}

/** Warna header mengikuti bagian halaman yang sedang berada di bawahnya. */
function setupTone(scroll) {
  const bar = document.querySelector('[data-bar]');
  const ledge = document.querySelector('[data-ledge]');
  const areas = [...document.querySelectorAll('main > section, [data-chapter], .footer')];
  const links = [...bar.querySelectorAll('.bar__links a')];
  const card = document.querySelector('[data-paper]');
  const tall = window.matchMedia(TALL_SCREEN);
  /** Bab malam menunggu di balik bagian chef, jadi baru mulai terlihat di tepi bawah bagian itu. */
  const visibleTop = (area) => (area.hasAttribute('data-behind') ? area.previousElementSibling.getBoundingClientRect().bottom : area.getBoundingClientRect().top);
  const covers = (y) => (area) => visibleTop(area) <= y && area.getBoundingClientRect().bottom > y;
  const at = (y) => areas.findLast(covers(y));
  const paintShore = createShorePainter();
  let painted = null;
  let lastY = 0;
  let stale = true;
  window.addEventListener('noa:tone', () => { stale = true; });

  scroll.onFrame(() => {
    const y = window.scrollY;
    if (y === lastY && !stale) return;
    const underBar = bar.offsetHeight / 2;
    const area = at(underBar);
    if (area && (stale || area !== painted)) paintShore(area);
    painted = area;
    stale = false;
    const top = tall.matches && covers(underBar)(card) ? card : area; // di ponsel kartu menu selebar layar, jadi ikut lewat di bawah header
    const bottom = at(window.innerHeight - ledge.offsetHeight / 2);
    bar.dataset.tone = top?.dataset.tone ?? 'dark';
    ledge.dataset.tone = bottom?.dataset.tone ?? 'dark';
    bar.classList.toggle('is-solid', Boolean(top) && !top.dataset.chapter);
    ledge.classList.toggle('is-solid', Boolean(bottom) && !bottom.dataset.chapter);
    ledge.classList.toggle('is-hidden', bottom?.id === 'reserve' || bottom?.classList.contains('footer'));
    const isReading = Boolean(top) && !top.dataset.chapter && y > lastY;
    bar.classList.toggle('is-hidden', isReading); // menepi hanya di bagian teks, saat digulir ke bawah
    const section = top?.closest('main > section');
    links.forEach((link) => {
      if (link.hash === `#${section?.id}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    lastY = y;
  });
}

export function setupHeader({ i18n, scroll }) {
  setupLanguage(i18n);
  setupStatus(i18n);
  setupMenu(scroll);
  setupTone(scroll);
}
