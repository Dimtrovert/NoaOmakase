import { GUEST_LIMIT, OPENING, WHATSAPP_NUMBER } from '../content/facts.js';
import { isClosedDate, jakartaParts, parseIsoDate, toIsoDate } from './hours.js';

const NAME_LIMIT = 80;
const NOTE_LIMIT = 400;

const WORDS = {
  en: {
    locale: 'en-GB',
    opening: 'Hello NOA, I would like to reserve a table.',
    name: 'Name', date: 'Date', guests: 'Guests', seating: 'Seating', note: 'Note',
    counter: 'Omakase counter', private: 'Private dining room',
  },
  id: {
    locale: 'id-ID',
    opening: 'Halo NOA, saya ingin melakukan reservasi.',
    name: 'Nama', date: 'Tanggal', guests: 'Jumlah tamu', seating: 'Tempat', note: 'Catatan',
    counter: 'Konter omakase', private: 'Ruang privat',
  },
};

const SEATING = ['counter', 'private'];

function checkName(name) {
  const trimmed = name.trim();
  if (!trimmed) return 'name-required';
  return trimmed.length > NAME_LIMIT ? 'name-long' : null;
}

function checkDate(date, now) {
  if (!date || !parseIsoDate(date)) return 'date-required';
  const today = toIsoDate(now);
  const tonightIsOver = date === today && jakartaParts(now).minutes >= OPENING.closesAt;
  if (date < today || tonightIsOver) return 'date-past';
  return isClosedDate(date) ? 'date-monday' : null;
}

function checkGuests(guests) {
  const count = Number(guests);
  const valid = guests !== '' && Number.isInteger(count) && count >= 1 && count <= GUEST_LIMIT;
  return valid ? null : 'guests-range';
}

/** @returns objek berisi kode kesalahan per kolom; kosong berarti sah. */
export function validateReservation({ name, date, guests, seating }, now) {
  const checks = {
    name: checkName(name),
    date: checkDate(date, now),
    guests: checkGuests(guests),
    seating: SEATING.includes(seating) ? null : 'seating-unknown',
  };
  return Object.fromEntries(Object.entries(checks).filter(([, code]) => code));
}

function writeDate(date, locale) {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(parseIsoDate(date)).replace(/^(\p{L}+) (\d)/u, '$1, $2');
}

function composeMessage({ name, date, guests, seating, note }, language, blank) {
  const words = WORDS[language];
  const trimmedNote = note.trim().slice(0, NOTE_LIMIT);
  return [
    words.opening,
    '',
    `${words.name}: ${name.trim() || blank}`,
    `${words.date}: ${date && parseIsoDate(date) ? writeDate(date, words.locale) : blank}`,
    `${words.guests}: ${guests || blank}`,
    `${words.seating}: ${words[seating] ?? blank}`,
    ...(trimmedNote ? [`${words.note}: ${trimmedNote}`] : []),
  ].join('\n');
}

/** Pesan yang dikirim; panggil hanya setelah validateReservation menyatakan sah. */
export const buildReservationMessage = (values, language) => composeMessage(values, language, '');

/** Pesan yang sama selagi formulir masih diisi; kolom kosong tampil sebagai titik-titik. */
export const previewReservationMessage = (values, language) => composeMessage(values, language, '…');

export function whatsappUrl(message) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
