import { EVENTS } from '../content/facts.js';

/** Pengumuman yang masih berlaku, atau null. */
export function activeEvent(now) {
  return EVENTS.find((event) => now.getTime() < Date.parse(event.until)) ?? null;
}
