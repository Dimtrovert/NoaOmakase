import { GUEST_LIMIT, OPENING, WHATSAPP_NUMBER } from '../content/facts.js';

const MARK = /\{\{(\w+)\}\}/g;
const pad = (value) => String(value).padStart(2, '0');

/** 1050 → "17.30" */
export const clock = (minutes, separator = '.') => `${pad(Math.floor(minutes / 60))}${separator}${pad(minutes % 60)}`;

/** "628212228883" → "+62 821 2228 883" */
export const prettyPhone = (number) => number.replace(/^(\d{2})(\d{3})(\d{4})(\d+)$/, '+$1 $2 $3 $4');

export const FACTS_TEXT = {
  opens: clock(OPENING.opensAt),
  closes: clock(OPENING.closesAt),
  opensIso: clock(OPENING.opensAt, ':'),
  closesIso: clock(OPENING.closesAt, ':'),
  whatsapp: WHATSAPP_NUMBER,
  phone: prettyPhone(WHATSAPP_NUMBER),
  guestLimit: String(GUEST_LIMIT),
};

/** Mengisi penanda seperti {{opens}} di HTML saat halaman disusun oleh Vite. */
export function fillFacts(html) {
  return html.replace(MARK, (mark, name) => {
    if (!(name in FACTS_TEXT)) throw new Error(`Penanda ${mark} tidak dikenal. Pilihannya: ${Object.keys(FACTS_TEXT).join(', ')}`);
    return FACTS_TEXT[name];
  });
}
