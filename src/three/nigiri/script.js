/**
 * Naskah waktu untuk hero dan enam langkah. Satuan: "ketukan" scroll.
 * Dipakai bersama oleh kamera 3D dan teks di halaman supaya selalu serempak.
 */
export const HERO_OUT = 0.7;
export const STEP_STARTS = [1.35, 2.75, 3.75, 5.0, 6.05, 7.15];
/** Teks langkah pertama datang selagi butir nasi masih melayang, supaya layar tidak kosong sesudah teks hero pergi. */
export const TEXT_STARTS = [0.8, ...STEP_STARTS.slice(1)];
export const SCRIPT_END = 8.4;

/** Teks langkah yang tampil pada ketukan tertentu, -1 bila masih di hero. */
export function stepAt(beat) {
  return TEXT_STARTS.findLastIndex((start) => beat >= start);
}
