import { isWide } from '../../lib/layout.js';
import { clamp } from '../../lib/math.js';

const PHOTO_ASPECT = 1440 / 1797;
/** Layar lebar: foto menempel di kanan, judul di sisi kirinya. `focus` = bagian foto yang berada di tengah tinggi layar. */
const WIDE = { width: 0.62, focus: 0.56 };
/** Layar tegak: foto memenuhi layar dan diangkat supaya kartu menu tampil di atas judul. */
const TALL = { menu: { x: 0.355, y: 0.5 }, menuHeight: 0.38, lift: 0.1 };

function frameWide(aspect) {
  const width = Math.max(WIDE.width, PHOTO_ASPECT / aspect);
  const height = (width * aspect) / PHOTO_ASPECT;
  return { width, height, left: 1 - width, top: clamp(0.5 - WIDE.focus * height, 1 - height, 0) };
}

function frameTall(aspect) {
  const width = Math.max(1, PHOTO_ASPECT / aspect);
  const height = (width * aspect) / PHOTO_ASPECT;
  return {
    width,
    height,
    left: clamp(0.5 - TALL.menu.x * width, 1 - width, 0),
    top: clamp(TALL.menuHeight - TALL.menu.y * height, 1 - height - TALL.lift, 0),
  };
}

/** Letak foto meja di layar. Semua nilai adalah bagian lebar atau tinggi layar, dihitung dari kiri atas. */
export const frameOpening = ({ aspect }) => (isWide(aspect) ? frameWide(aspect) : frameTall(aspect));
