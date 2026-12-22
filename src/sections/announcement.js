import { activeEvent } from '../lib/events.js';

const CHECK_INTERVAL_MS = 60_000;

/** Pengumuman acara dari facts.js, di bilah bawah dan di samping formulir reservasi. */
export function setupAnnouncement({ i18n }) {
  const ledge = document.querySelector('[data-event-ledge]');
  const notice = document.querySelector('[data-event-notice]');
  const image = notice.querySelector('img');

  function render() {
    const event = activeEvent(new Date());
    ledge.hidden = !event;
    notice.hidden = !event;
    if (!event) return;
    ledge.querySelector('a').textContent = i18n.pick(event.ledge);
    image.src = `./img/photo/${event.photo}-sm.webp`;
    image.alt = i18n.pick(event.alt);
    notice.querySelector('h3').textContent = i18n.pick(event.title);
    notice.querySelector('p').textContent = i18n.pick(event.line);
    notice.querySelector('[data-pick-date]').dataset.pickDate = event.date;
  }

  render();
  i18n.onChange(render);
  setInterval(render, CHECK_INTERVAL_MS);
}
