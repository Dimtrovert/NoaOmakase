import { isWide } from '../../lib/layout.js';

/** Letak roda nigiri. Semua ukuran dalam bagian tinggi layar; y dihitung dari tengah layar ke atas. */

export const STEP = 0.92; // radian antara dua potong di roda
export const LEAN = 0.55; // potong ikut miring sebesar bagian ini dari sudutnya di roda
/** Potong di sebelahnya: ukurannya dibanding yang di tengah, seberapa jauh di belakang, dan pengecilan karena jarak itu. */
export const NEIGHBOUR = { size: 0.58, behind: 1.6, nearness: 0.862 };

const HEADER = 0.15;
const REST_Y = 0.045; // letak biasa bila teksnya tidak mendesak
const WIDTH = 0.47; // bagian lebar layar
const LARGEST = 0.86;
const SMALLEST = 0.2;
const SHADOW = 0.03; // bayangan di bawah potong, dibanding lebarnya
const MARGIN = 0.02;

/**
 * `outline` = garis tepi potong pada fotonya, dibanding lebarnya: `head` dan `foot` = dari tengah ke atas dan ke bawah
 * (di sisi teks), `crown` = titik tertingginya saat miring sebagai tetangga di kiri.
 */
function framePiece({ aspect, textTop, listBottom }, { head, foot, crown }, radius) {
  const below = foot + SHADOW;
  const room = (textTop - HEADER) / (head + below);
  const scale = Math.max(SMALLEST, Math.min(aspect * WIDTH, LARGEST, room));
  const y = Math.max(0.5 - textTop + below * scale, Math.min(REST_Y, 0.5 - HEADER - head * scale));
  const highest = (0.5 - listBottom - MARGIN) / NEIGHBOUR.nearness - crown * NEIGHBOUR.size * scale;
  return { y, scale, drop: Math.max(radius * 0.95, (y - highest) / (1 - Math.cos(STEP))) };
}

/** `textTop` = tepi atas teks keterangan, `listBottom` = tepi bawah daftar nama, dari tepi atas layar. */
export function frameWheel(screen, outlines) {
  const { aspect } = screen;
  if (!isWide(aspect)) {
    const piece = { y: 0.17, scale: aspect * 0.86, drop: aspect * 1.19 };
    return { isWide: false, x: 0, y: piece.y, radius: aspect * 1.25, pieces: outlines.map(() => piece) };
  }
  const radius = aspect * 0.78;
  const pieces = outlines.map((outline) => framePiece(screen, outline, radius));
  const y = pieces.reduce((sum, piece) => sum + piece.y, 0) / pieces.length; // pusat cahaya di latar tidak ikut berpindah
  return { isWide: true, x: aspect * 0.115, y, radius, pieces };
}
