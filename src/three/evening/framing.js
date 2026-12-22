import { lerp } from '../../lib/math.js';

export const FOV = 28; // derajat
export const WIDE_FROM = 1.1; // rasio layar; di bawah ini teks berada di bawah gambar

/** Tinggi layar dalam satuan konter, untuk setiap satu satuan jarak kamera. */
const REACH = 2 * Math.tan((FOV * Math.PI) / 360);
const CLOSE_DISTANCE = 10;
const FAR_DISTANCE = 15.6;
/** Bagian lebar layar milik teks di kiri. Dari situ sampai tepi kartu menu adalah tempat hidangan. */
const TEXT_SHARE = 0.36;
const PLATE_SPAN = 3.2; // satuan konter yang harus muat di tempat itu
const TABLE = { span: 9, middle: -0.2 }; // meja penuh di penutup, dari tepi kiri layar sampai kartu
const TALL_SPAN = { close: 3.95, far: 4.75 };
const TALL_DISTANCE = { close: 12.4, far: 14 }; // di tablet tegak tinggi layar yang membatasi, bukan lebarnya

const distanceFor = (span, share, aspect) => span / (share * REACH * aspect);

function frameWide({ aspect, cardLeft }, far) {
  const close = Math.max(CLOSE_DISTANCE, distanceFor(PLATE_SPAN, cardLeft - TEXT_SHARE, aspect));
  const back = Math.max(FAR_DISTANCE, distanceFor(TABLE.span, cardLeft, aspect));
  const middle = TABLE.middle / (REACH * back * aspect);
  return {
    distance: lerp(close, back, far),
    shiftX: lerp((TEXT_SHARE + cardLeft) / 2, cardLeft / 2 - middle, far) - 0.5,
    shiftY: lerp(-0.035, 0.02, far),
  };
}

function frameTall({ aspect }, far) {
  const close = Math.max(TALL_DISTANCE.close, distanceFor(TALL_SPAN.close, 1, aspect));
  const back = Math.max(TALL_DISTANCE.far, distanceFor(TALL_SPAN.far, 1, aspect));
  return { distance: lerp(close, back, far), shiftX: 0, shiftY: lerp(0.15, 0.17, far) };
}

/**
 * Jarak kamera dan geseran gambar (bagian lebar dan tinggi layar) supaya hidangan tidak tertutup teks atau kartu menu.
 * `cardLeft` = tepi kiri kartu, 0 sampai 1. `far` = 0 saat satu hidangan disajikan, 1 saat seluruh meja terlihat.
 */
export const frameTable = (screen, far) => (screen.aspect > WIDE_FROM ? frameWide(screen, far) : frameTall(screen, far));
