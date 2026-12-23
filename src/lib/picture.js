const LIVE = 'is-live';
const STILL = 'is-still';
/** Yang dipertahankan dari foto selama memudar. Aturannya di still.css berhenti berlaku begitu `is-still` dilepas. */
const LOOK = ['background-image', 'background-position', 'background-size', 'background-repeat', 'background-color'];

const stillOf = (section) => section.querySelector('.chapter__still');

function mark(section, state) {
  [LIVE, STILL].forEach((name) => section.classList.toggle(name, name === state));
}

/** Adegan 3D tampil di bab ini. Foto yang sedang terlihat dipertahankan selama memudar di atasnya. */
export function showScene(section) {
  const still = stillOf(section);
  if (still) {
    const seen = getComputedStyle(still);
    LOOK.map((name) => [name, seen.getPropertyValue(name)]).forEach(([name, value]) => still.style.setProperty(name, value));
  }
  mark(section, LIVE);
}

/** Foto dari still.css tampil di bab ini, sampai adegannya siap. */
export function showPhoto(section) {
  const still = stillOf(section);
  if (still) LOOK.forEach((name) => still.style.removeProperty(name));
  mark(section, STILL);
}

export function isOnScreen(section) {
  const { top, bottom } = section.getBoundingClientRect();
  return top < window.innerHeight && bottom > 0;
}

/** Bab yang adegannya belum siap memakai foto; yang sudah siap dibiarkan. */
export function showMissingPhotos(sections) {
  sections.filter((section) => !section.classList.contains(LIVE)).forEach(showPhoto);
}
