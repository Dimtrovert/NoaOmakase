import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const ANCHOR_SECONDS = 1.8;

/**
 * Satu detak untuk semuanya: gulir halus, lalu ScrollTrigger, lalu gambar 3D.
 * Dengan begitu teks dan kanvas tidak pernah selisih satu frame.
 */
export function createScroll({ reducedMotion }) {
  const lenis = reducedMotion ? null : new Lenis({ lerp: 0.11, wheelMultiplier: 0.95, anchors: false });
  const frameTasks = new Set();
  lenis?.on('scroll', ScrollTrigger.update);
  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add((time, deltaMs) => {
    lenis?.raf(time * 1000);
    frameTasks.forEach((task) => task(time, deltaMs / 1000));
  });

  function goTo(target) {
    if (lenis) lenis.scrollTo(target, { duration: ANCHOR_SECONDS, lock: false });
    else target.scrollIntoView();
  }

  /** Tautan #jangkar menggulir halus dan memindahkan fokus keyboard ke tujuannya. */
  function handleAnchor(event) {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    window.dispatchEvent(new CustomEvent('noa:navigate', { detail: { target } }));
    goTo(target);
    history.replaceState(null, '', link.hash);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
  document.addEventListener('click', handleAnchor);

  return {
    goTo,
    onFrame: (task) => frameTasks.add(task),
    pause: () => { lenis?.stop(); document.documentElement.classList.add('is-locked'); },
    resume: () => { lenis?.start(); document.documentElement.classList.remove('is-locked'); },
    refresh: () => { lenis?.resize(); ScrollTrigger.refresh(); },
  };
}
