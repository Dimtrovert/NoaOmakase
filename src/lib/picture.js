const LIVE = 'is-live';
const STILL = 'is-still';

function mark(section, state) {
  [LIVE, STILL].forEach((name) => section.classList.toggle(name, name === state));
}

/** Adegan 3D tampil di bab ini. */
export const showScene = (section) => mark(section, LIVE);

/** Foto dari still.css tampil di bab ini, sampai adegannya siap. */
export const showPhoto = (section) => mark(section, STILL);

/** Bab yang adegannya belum siap memakai foto; yang sudah siap dibiarkan. */
export function showMissingPhotos(sections) {
  sections.filter((section) => !section.classList.contains(LIVE)).forEach(showPhoto);
}
