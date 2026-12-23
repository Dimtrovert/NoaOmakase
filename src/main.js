import { indonesian } from './content/id.js';
import { createChapters } from './lib/chapters.js';
import { createI18n } from './lib/i18n.js';
import { isOnScreen, showMissingPhotos } from './lib/picture.js';
import { canDraw3D, detectQuality } from './lib/quality.js';
import { createScroll } from './lib/scroll.js';
import { setupAnnouncement } from './sections/announcement.js';
import { setupChef } from './sections/chef.js';
import { setupDrift } from './sections/drift.js';
import { setupEvening } from './sections/evening.js';
import { setupFilms } from './sections/film.js';
import { setupFooter } from './sections/footer.js';
import { setupHeader } from './sections/header.js';
import { setupHouse } from './sections/house.js';
import { setupNigiri } from './sections/nigiri.js';
import { setupPieces } from './sections/pieces.js';
import { setupReserve } from './sections/reserve.js';
import { setupReveal } from './sections/reveal.js';
import { setupRooms } from './sections/rooms.js';
import { setupArrival, setupUni } from './sections/source.js';

const OPEN_BY_MS = 2_500; // sejak halaman diminta; lewat dari ini pengunjung melihat fotonya dulu, adegan 3D menyusul
const LAMPS_WARM = 3; // detik; setelah ini semua lampu konter sudah menyala penuh

const root = document.documentElement;
const canvas = document.querySelector('[data-stage]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.toggle('is-calm', reducedMotion);

const i18n = createI18n(indonesian);
const scroll = createScroll({ reducedMotion });
const chapters = createChapters({ reducedMotion, screenHeight: () => canvas.clientHeight || window.innerHeight });
const lamps = { litAt: null };
let stage = null;
let now = 0;

setupHeader({ i18n, scroll });
setupAnnouncement({ i18n });
const pieces = setupPieces({ i18n });
const arrival = setupArrival({ i18n });
const evening = setupEvening({ i18n });
const parts = {
  nigiri: chapters.add(setupNigiri({ i18n })),
  pieces: chapters.add(pieces),
  source: chapters.add(arrival),
  house: chapters.add(setupHouse()),
  evening: chapters.add(evening),
};
setupUni({ i18n, reducedMotion });
setupFilms({ reducedMotion });
setupChef({ reducedMotion });
setupRooms({ scroll, reducedMotion });
setupDrift({ reducedMotion });
setupReserve({ i18n });
setupFooter({ reducedMotion });
setupReveal();
i18n.start();

// Cerita di halaman berjalan sejak awal; gambar 3D menyusul begitu siap.
new ResizeObserver(() => { chapters.measure(); scroll.refresh(); }).observe(document.querySelector('main'));
new ResizeObserver(() => { chapters.measure(); stage?.resize(); }).observe(canvas);
window.addEventListener('noa:navigate', ({ detail }) => stage?.expect(detail.target));
scroll.onFrame((time, dt) => {
  now = time;
  chapters.advance(dt);
  stage?.frame(time, dt);
});

function setLoaded(amount) {
  document.querySelector('[data-loader-line]').style.transform = `scaleX(${amount})`;
}

/** Menutup layar pembuka dan memperlihatkan halaman. */
function reveal() {
  root.classList.add('is-ready');
  scroll.refresh();
}

/**
 * Membuka halaman dengan foto; adegan 3D menggantikannya per bab begitu siap. Foto bab lain baru diunduh saat
 * pengunjung mulai menggulir, supaya tidak merebut jaringan dari adegan pembuka.
 */
function revealWithPhotos() {
  const sections = Object.values(parts).map(({ section }) => section);
  showMissingPhotos(sections.filter(isOnScreen));
  window.addEventListener('scroll', () => { if (!stage) showMissingPhotos(sections); }, { once: true, passive: true });
  reveal();
}

async function startStage() {
  setLoaded(0.2);
  const [{ createStage }, { attachScenes }] = await Promise.all([import('./three/stage.js'), import('./three/scenes.js')]);
  setLoaded(0.45);
  const next = createStage({ canvas, quality: detectQuality(), reducedMotion });
  const first = attachScenes(next, parts, {
    lamps, pieces: pieces.state, placeLabels: arrival.placeLabels, card: evening.card,
  });
  next.resize();
  await Promise.all([first.load(), document.fonts.ready]);
  setLoaded(1);
  stage = next;
  stage.resize(); // layar bisa diputar selagi memuat
  const isOpen = root.classList.contains('is-ready');
  lamps.litAt = isOpen ? now - LAMPS_WARM : now; // tamu yang sudah melihat fotonya tidak perlu melihat lampu padam
  reveal();
}

function handleStageError(error) {
  console.error('Adegan 3D tidak bisa dimulai, foto ditampilkan sebagai gantinya.', error);
  revealWithPhotos();
}

if (canDraw3D()) {
  const slowTimer = setTimeout(revealWithPhotos, Math.max(0, OPEN_BY_MS - performance.now()));
  startStage().catch(handleStageError).finally(() => clearTimeout(slowTimer));
} else {
  revealWithPhotos();
}
