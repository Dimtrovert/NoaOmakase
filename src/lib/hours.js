import { OPENING } from '../content/facts.js';

const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000; // WIB tidak mengenal waktu musim panas
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Hari dan jam di Jakarta, di mana pun pengunjung berada. */
export function jakartaParts(now) {
  const local = new Date(now.getTime() + JAKARTA_OFFSET_MS);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth() + 1,
    day: local.getUTCDate(),
    weekday: local.getUTCDay(),
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
  };
}

export function toIsoDate(now) {
  const { year, month, day } = jakartaParts(now);
  return [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
}

const isOpenDay = (weekday) => OPENING.days.includes(weekday);

function nextOpenWeekday(weekday) {
  const upcoming = Array.from({ length: 7 }, (_, i) => (weekday + 1 + i) % 7);
  return upcoming.find(isOpenDay);
}

/** @returns {{state: 'open'|'later-today'|'closed', nextWeekday?: number}} */
export function getOpeningStatus(now) {
  const { weekday, minutes } = jakartaParts(now);
  if (isOpenDay(weekday)) {
    if (minutes < OPENING.opensAt) return { state: 'later-today', nextWeekday: weekday };
    if (minutes < OPENING.closesAt) return { state: 'open' };
  }
  return { state: 'closed', nextWeekday: nextOpenWeekday(weekday) };
}

/** Mengubah "2026-12-28" menjadi Date (tengah hari UTC) atau null bila bukan tanggal nyata. */
export function parseIsoDate(iso) {
  const match = ISO_DATE.exec(iso);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null;
}

export function isClosedDate(iso) {
  const date = parseIsoDate(iso);
  return !date || !isOpenDay(date.getUTCDay());
}
