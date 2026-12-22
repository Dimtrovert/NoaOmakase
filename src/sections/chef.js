import gsap from 'gsap';

/** Film chef melebar dari sebuah jendela kecil sampai memenuhi layar. */
export function setupChef({ reducedMotion }) {
  if (reducedMotion) return;
  const film = document.querySelector('.chef__film');
  gsap.fromTo(film, { '--inset': 1 }, {
    '--inset': 0,
    ease: 'none',
    scrollTrigger: { trigger: film, start: 'top 90%', end: 'top 8%', scrub: true },
  });
}
