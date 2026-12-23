/**
 * Menyusun font mini yang hanya berisi huruf yang dipakai situs: huruf Jepang (10 KB, bukan 2 MB) dan huruf Latin
 * bergaris atas seperti di "dōzo" (1 KB, bukan 200 KB). Jalankan `npm run fonts` setiap kali menambah huruf seperti itu.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';

const root = new URL('../', import.meta.url);
const JAPANESE = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/gu;
const ACCENTED = /[\u0100-\u017f]/gu; // sama dengan `unicode-range` di src/styles/base.css
const NOTO = '@fontsource-variable/noto-serif-display/files/noto-serif-display-latin-ext-wght';
const FONTS = [
  { letters: JAPANESE, source: '@fontsource/shippori-mincho/files/shippori-mincho-japanese-400-normal.woff', target: 'shippori-noa' },
  { letters: ACCENTED, source: `${NOTO}-normal.woff2`, target: 'noto-display-macron' },
  { letters: ACCENTED, source: `${NOTO}-italic.woff2`, target: 'noto-display-macron-italic' },
];

const files = readdirSync(new URL('src/', root), { recursive: true }).filter((name) => /\.(js|html)$/.test(name));
const text = files.map((name) => readFileSync(new URL(`src/${name.replaceAll('\\', '/')}`, root), 'utf8')).join('');

for (const { letters, source, target } of FONTS) {
  const characters = [...new Set(text.match(letters))].sort().join('');
  const font = await subsetFont(readFileSync(new URL(`node_modules/${source}`, root)), characters, { targetFormat: 'woff2' });
  writeFileSync(new URL(`src/assets/fonts/${target}.woff2`, root), font);
  console.info(`${target}: ${characters.length} huruf, ${(font.length / 1024).toFixed(1)} KB: ${characters}`);
}
