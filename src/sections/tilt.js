import gsap from 'gsap';

const MAX_DEGREES = 9;

/** Kartu foto yang miring mengikuti kursor, seolah dipegang. */
export function addTilt(cards) {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  cards.forEach((card) => {
    const options = { duration: 0.7, ease: 'power3.out' };
    const turnX = gsap.quickTo(card, 'rotationX', options);
    const turnY = gsap.quickTo(card, 'rotationY', options);
    gsap.set(card, { transformPerspective: 900 });
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      turnY(((event.clientX - box.left) / box.width - 0.5) * 2 * MAX_DEGREES);
      turnX(-((event.clientY - box.top) / box.height - 0.5) * 2 * MAX_DEGREES);
    });
    card.addEventListener('pointerleave', () => { turnX(0); turnY(0); });
  });
}
