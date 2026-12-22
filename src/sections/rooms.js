import gsap from 'gsap';

const NEXT_KEYS = ['ArrowRight', 'ArrowDown'];
const PREVIOUS_KEYS = ['ArrowLeft', 'ArrowUp'];

/** Tab ruangan: konter dan ruang privat. Panah keyboard memindahkan pilihan. */
function setupTabs(scroll) {
  const tabs = [...document.querySelectorAll('[data-rooms-tabs] [role="tab"]')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

  function show(index, { focus = false } = {}) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    panels[index].classList.add('is-entering');
    panels[index].addEventListener('animationend', () => panels[index].classList.remove('is-entering'), { once: true });
    if (focus) tabs[index].focus({ preventScroll: true });
    scroll.refresh();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => show(index));
    tab.addEventListener('keydown', (event) => {
      const step = NEXT_KEYS.includes(event.key) ? 1 : PREVIOUS_KEYS.includes(event.key) ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      show((index + step + tabs.length) % tabs.length, { focus: true });
    });
  });
}

/** Laci sumpit terbuka mengikuti gulir. */
function setupDrawer() {
  const drawer = document.querySelector('[data-drawer]');
  gsap.fromTo(drawer.querySelector('.drawer__slot img'), { yPercent: -72 }, {
    yPercent: 0,
    ease: 'none',
    scrollTrigger: { trigger: drawer, start: 'top 78%', end: 'top 12%', scrub: true },
  });
}

export function setupRooms({ scroll, reducedMotion }) {
  setupTabs(scroll);
  if (!reducedMotion) setupDrawer();
}
