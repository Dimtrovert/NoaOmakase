import { lerp, smoothstep } from '../lib/math.js';
import { quadTransform } from '../lib/quad.js';

const FLYING = 'is-flying'; // evening.css: hanya berlaku selama adegan 3D malam tampil
const ARC = 0.015; // kartu melengkung naik di tengah jalan; bagian dari tinggi layar
const PRINT_SHOWS = 0.35; // cetakan kartu muncul perlahan di atas kartu pada foto

/** Sudut kartu di tempat akhirnya menurut CSS, dalam piksel dari sudut kiri atas kartu. */
function readHome(card) {
  const { transform, transformOrigin } = getComputedStyle(card);
  const matrix = new DOMMatrix(transform);
  const [originX, originY] = transformOrigin.split(' ').map(parseFloat);
  const { offsetWidth: width, offsetHeight: height } = card;
  return [[0, 0], [width, 0], [width, height], [0, height]].map(([x, y]) => {
    const point = matrix.transformPoint(new DOMPoint(x - originX, y - originY));
    return [point.x / point.w + originX, point.y / point.w + originY];
  });
}

/** Gaya kartu di tengah jalan: dari `from` (di atas serbet pada foto) ke `home`, dalam piksel dari kiri atas kartu. */
function flightStyle({ box, from, home, rise, hidden, slide, lift }) {
  const bend = Math.sin(lift * Math.PI) * rise;
  const points = from.map(([x, y], i) => [lerp(x, home[i][0], lift), lerp(y, home[i][1], lift) - bend]);
  return {
    '--flight': quadTransform(box, points),
    '--cover': hidden > 0 ? `inset(0 0 ${(hidden * 100).toFixed(1)}% 0)` : 'none',
    '--print': smoothstep(0, PRINT_SHOWS, slide).toFixed(3),
    '--dusk': (1 - lift).toFixed(3),
  };
}

/**
 * Kartu menu keluar dari serbet pada foto pembuka, lalu terbang ke tempatnya di kanan layar.
 * Tanpa adegan 3D, atau begitu adegannya terputus, kartu mengikuti letak biasa di evening.css.
 */
export function createCardFlight(card) {
  const section = card.closest('section');
  let home = [];
  let box = { left: 0, top: 0, width: 1, height: 1 };
  let view = { width: 1, height: 1 };

  const land = () => card.classList.remove(FLYING);

  /** Membaca letak akhir kartu; terbangnya dimatikan sebentar, karena letak itu milik CSS biasa. */
  function readPlace() {
    const isFlying = card.classList.contains(FLYING);
    const shown = card.style.getPropertyValue('--shown');
    land();
    card.style.setProperty('--shown', 1);
    home = readHome(card);
    box = { left: card.offsetLeft, top: card.offsetTop, width: card.offsetWidth, height: card.offsetHeight };
    card.style.setProperty('--shown', shown);
    card.classList.toggle(FLYING, isFlying);
  }
  new ResizeObserver(readPlace).observe(card); // tinggi kartu berubah saat bahasanya diganti

  /** Dipanggil setiap ukuran layar berubah; `screen` = layar tempat adegannya dibingkai. */
  function measure(screen) {
    view = { width: screen.width, height: screen.height };
    land();
    readPlace();
  }

  /**
   * `corners` = sudut kartu pada foto (bagian layar), `hidden` = bagian kartu yang masih tertutup serbet,
   * `slide` = seberapa jauh kartu sudah ditarik, `lift` = 0 di serbet sampai 1 di tempatnya.
   */
  function place({ corners, hidden, slide, lift }) {
    if (slide <= 0 || lift >= 1) { land(); return; }
    const from = corners.map(([x, y]) => [x * view.width - box.left, y * view.height - box.top]);
    const style = flightStyle({ box, from, home, rise: ARC * view.height, hidden, slide, lift });
    Object.entries(style).forEach(([name, value]) => card.style.setProperty(name, value));
    card.classList.add(FLYING);
  }

  return {
    measure,
    place,
    /** Tepi kiri kartu sebagai bagian lebar layar. */
    edge: () => card.offsetLeft / section.clientWidth,
    /** Tinggi kartu dibanding lebarnya. */
    ratio: () => box.height / box.width,
  };
}
