/**
 * Naskah waktu untuk hero dan enam langkah. Satuan: "ketukan" scroll.
 * Dipakai bersama oleh kamera 3D dan teks di halaman supaya selalu serempak.
 */
export const HERO_OUT = 0.7;
export const STEP_STARTS = [1.35, 2.75, 3.75, 5.0, 6.05, 7.15];
export const SCRIPT_END = 8.4;

/** Langkah yang sedang berjalan pada ketukan tertentu, -1 bila masih di hero. */
export function stepAt(beat) {
  return STEP_STARTS.findLastIndex((start) => beat >= start);
}
