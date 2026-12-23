const POSTER_MARGIN = '300% 0px'; // gambar diamnya datang lebih dulu, supaya tempatnya tidak pernah kosong
const LOAD_MARGIN = '80% 0px';

/** Menjalankan `task` sekali, saat `node` masuk ke jarak `rootMargin` dari layar. */
function onceNear(node, rootMargin, task) {
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    task();
  }, { rootMargin }).observe(node);
}

/** Video senyap yang baru diunduh saat hampir terlihat, dan berhenti saat keluar layar. */
function setupFilm(video, reducedMotion) {
  const toggle = video.parentElement.querySelector('[data-video-toggle]');
  let paused = reducedMotion;
  let inView = false;

  function mark(value) {
    paused = value;
    toggle.setAttribute('aria-pressed', String(paused));
  }
  function apply() {
    if (paused || !inView) { video.pause(); return; }
    // hanya penolakan autoplay yang dianggap jeda; pemutaran yang terputus karena digulir dibiarkan
    video.play().catch((error) => { if (error.name === 'NotAllowedError') mark(true); });
  }
  mark(paused);

  onceNear(video, POSTER_MARGIN, () => { video.poster = video.dataset.poster; });
  onceNear(video, LOAD_MARGIN, () => { video.src = video.dataset.src; apply(); });
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; apply(); }, { threshold: 0.2 }).observe(video);
  toggle.addEventListener('click', () => { mark(!paused); apply(); });
}

export function setupFilms({ reducedMotion }) {
  document.querySelectorAll('video[data-loop]').forEach((video) => setupFilm(video, reducedMotion));
}
