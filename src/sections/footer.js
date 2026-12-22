import gsap from 'gsap';

/** Nigiri melintas di atas nama NOA raksasa saat halaman berakhir. */
export function setupFooter({ reducedMotion }) {
  document.querySelector('[data-year]').textContent = String(new Date().getFullYear());
  if (reducedMotion) return;
  const footer = document.querySelector('[data-footer]');
  const timeline = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: footer, start: 'top 85%', end: 'bottom bottom', scrub: true },
  });
  timeline
    .fromTo(footer.querySelector('.footer__word'), { yPercent: 38 }, { yPercent: 0 }, 0)
    .fromTo(footer.querySelector('[data-footer-piece]'), { xPercent: 46, rotation: 13, yPercent: -34 }, { xPercent: 0, rotation: -5, yPercent: 0 }, 0);
}
