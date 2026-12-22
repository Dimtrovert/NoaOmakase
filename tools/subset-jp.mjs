/**
 * Menyusun font Jepang mini yang hanya berisi huruf yang dipakai situs (sekitar 10 KB, bukan 2 MB).
 * Jalankan `npm run font:jp` setiap kali menambah huruf Jepang baru.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';

const root = new URL('../', import.meta.url);
const JAPANESE = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/gu;
const SOURCE = 'node_modules/@fontsource/shippori-mincho/files/shippori-mincho-japanese-400-normal.woff';
const TARGET = 'src/assets/fonts/shippori-noa.woff2';

const files = readdirSync(new URL('src/', root), { recursive: true }).filter((name) => /\.(js|html)$/.test(name));
const text = files.map((name) => readFileSync(new URL(`src/${name.replaceAll('\\', '/')}`, root), 'utf8')).join('');
const characters = [...new Set(text.match(JAPANESE))].sort().join('');

const font = await subsetFont(readFileSync(new URL(SOURCE, root)), characters, { targetFormat: 'woff2' });
writeFileSync(new URL(TARGET, root), font);
console.info(`${characters.length} huruf, ${(font.length / 1024).toFixed(1)} KB: ${characters}`);
