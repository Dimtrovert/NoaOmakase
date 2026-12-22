const LOAD_MARGIN = '80% 0px';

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

  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    video.src = video.dataset.src;
    apply();
  }, { rootMargin: LOAD_MARGIN }).observe(video);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; apply(); }, { threshold: 0.2 }).observe(video);
  toggle.addEventListener('click', () => { mark(!paused); apply(); });
}

export function setupFilms({ reducedMotion }) {
  document.querySelectorAll('video[data-loop]').forEach((video) => setupFilm(video, reducedMotion));
}
