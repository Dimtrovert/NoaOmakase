export const LANGUAGES = ['en', 'id'];
const STORAGE_KEY = 'noa-language';

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // penyimpanan diblokir: cukup pakai bahasa bawaan
  }
}

function store(language) {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // tanpa penyimpanan, pilihan bahasa hanya berlaku selama halaman terbuka
  }
}

function initialLanguage() {
  const stored = readStored();
  if (LANGUAGES.includes(stored)) return stored;
  return navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'en';
}

const parsePairs = (text) => text.split(';').map((pair) => pair.split(':').map((part) => part.trim()));

/**
 * Teks Inggris hidup di HTML (`data-t="kunci"`), teks Indonesia di content/id.js.
 * Atribut memakai `data-t-attr="aria-label:kunci"`.
 */
export function createI18n(indonesian) {
  const slots = [
    ...[...document.querySelectorAll('[data-t]')].map((node) => ({
      key: node.dataset.t,
      english: node.innerHTML,
      write: (value) => { node.innerHTML = value; },
    })),
    ...[...document.querySelectorAll('[data-t-attr]')].flatMap((node) => parsePairs(node.dataset.tAttr).map(([name, key]) => ({
      key,
      english: node.getAttribute(name),
      write: (value) => node.setAttribute(name, value),
    }))),
  ];
  const listeners = new Set();
  let language = 'en';

  function set(next) {
    if (!LANGUAGES.includes(next)) return;
    language = next;
    document.documentElement.lang = next;
    slots.forEach(({ key, english, write }) => write(next === 'id' ? indonesian[key] ?? english : english));
    listeners.forEach((listener) => listener(next));
  }

  return {
    get language() { return language; },
    /** Memilih teks dari objek { en, id }. */
    pick: (text) => text[language],
    start: () => set(initialLanguage()),
    choose: (next) => { set(next); store(next); },
    onChange: (listener) => { listeners.add(listener); },
  };
}
