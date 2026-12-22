import { clamp, damp } from './math.js';

const PROGRESS_LAMBDA = 9;

/** Letak bab di layar; `view` = posisi atas bidang gambar yang menempel (sticky). */
export function locateChapter({ top, height }, scrollY, screen) {
  const start = top - scrollY;
  const end = start + height;
  const view = start > 0 ? start : Math.min(0, end - screen);
  return { start, end, view, top: Math.max(0, start), bottom: Math.min(screen, end) };
}

export const progressOf = (area, height, screen) => clamp(-area.start / Math.max(1, height - screen));

/** Menghitung kemajuan tiap bab dan menggerakkan teksnya. Tidak tahu apa pun soal 3D. */
export function createChapters({ reducedMotion, screenHeight }) {
  const chapters = [];
  let screen = 1;

  function add({ section, onProgress = () => {} }) {
    const chapter = { section, onProgress, top: 0, height: 0, shown: 0, area: null, visible: false }; // tinggi 0: belum terlihat sampai diukur
    chapters.push(chapter);
    return chapter;
  }

  function measure() {
    screen = screenHeight();
    chapters.forEach((chapter) => {
      const box = chapter.section.getBoundingClientRect();
      chapter.top = box.top + window.scrollY;
      chapter.height = box.height;
    });
  }

  function advance(dt) {
    chapters.forEach((chapter) => {
      chapter.area = locateChapter(chapter, window.scrollY, screen);
      chapter.visible = chapter.area.bottom > chapter.area.top;
      const target = progressOf(chapter.area, chapter.height, screen);
      const smooth = chapter.visible && !reducedMotion;
      chapter.shown = smooth ? damp(chapter.shown, target, PROGRESS_LAMBDA, dt) : target;
      if (chapter.visible) chapter.onProgress(chapter.shown);
    });
  }

  return { add, measure, advance };
}
