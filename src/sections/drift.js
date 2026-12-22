import gsap from 'gsap';

/**
 * Foto dengan `data-drift="14"` bergeser ±14% dari tingginya selama areanya
 * (`data-drift-area`) melewati layar, sehingga foto yang berdekatan terasa berlapis.
 */
export function setupDrift({ reducedMotion }) {
  if (reducedMotion) return;
  document.querySelectorAll('[data-drift]').forEach((node) => {
    const amount = Number(node.dataset.drift);
    gsap.fromTo(node, { yPercent: amount }, {
      yPercent: -amount,
      ease: 'none',
      scrollTrigger: { trigger: node.closest('[data-drift-area]'), start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}
