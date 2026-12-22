const PRELOAD_SCREENS = 1.75; // bab mulai dimuat saat jaraknya sekian layar
const PASSING_SPEED = 8; // layar per detik; guliran biasa dan usapan jari jauh di bawah ini
const SHORTEST_FRAME = 0.001; // detik

/** Mengukur kecepatan gulir dari posisi tiap frame, dalam layar per detik. Negatif berarti ke atas. */
export function createTravel() {
  let last = null;
  return function measure(position, seconds) {
    const moved = last === null ? 0 : position - last;
    last = position;
    return moved / Math.max(SHORTEST_FRAME, seconds);
  };
}

/**
 * Sebuah bab layak dimuat bila terlihat atau sebentar lagi terlihat di arah gulir.
 * Bab yang hanya dilewati, misalnya saat tombol di pembuka melompat ke formulir, tidak ikut diunduh.
 */
export function isWanted({ start, end }, screen, speed) {
  if (Math.abs(speed) > PASSING_SPEED) return false;
  const ahead = screen * PRELOAD_SCREENS;
  return speed < 0 ? start < screen && end > -ahead : start < ahead && end > 0;
}
