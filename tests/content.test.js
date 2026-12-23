import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { indonesian } from '../src/content/id.js';
import { COURSES } from '../src/content/courses.js';
import { PIECES } from '../src/content/pieces.js';
import { STEPS } from '../src/content/steps.js';
import reliefs from '../src/content/reliefs.json';

const sectionsDir = new URL('../src/sections/', import.meta.url);
const html = [
  readFileSync(new URL('../index.html', import.meta.url), 'utf8'),
  ...readdirSync(sectionsDir).filter((f) => f.endsWith('.html')).map((f) => readFileSync(new URL(f, sectionsDir), 'utf8')),
].join('\n');

const textKeys = [...html.matchAll(/data-t="([^"]+)"/g)].map((m) => m[1]);
const attributeKeys = [...html.matchAll(/data-t-attr="([^"]+)"/g)]
  .flatMap((m) => m[1].split(';').map((pair) => pair.split(':')[1].trim()));
const used = new Set([...textKeys, ...attributeKeys]);

describe('dwibahasa', () => {
  test('setiap teks di halaman punya terjemahan Indonesia', () => {
    expect([...used].filter((key) => !(key in indonesian))).toEqual([]);
  });

  test('tidak ada terjemahan yatim', () => {
    expect(Object.keys(indonesian).filter((key) => !used.has(key))).toEqual([]);
  });

  test('langkah, potongan, dan hidangan lengkap dalam dua bahasa', () => {
    const missing = [];
    const inspect = (value, path) => {
      if (Array.isArray(value)) return value.forEach((v, i) => inspect(v, `${path}[${i}]`));
      if (!value || typeof value !== 'object') return undefined;
      const languages = Object.keys(value);
      if (languages.includes('en') || languages.includes('id')) {
        if (!value.en?.trim() || !value.id?.trim()) missing.push(path);
        return undefined;
      }
      return Object.entries(value).forEach(([k, v]) => inspect(v, `${path}.${k}`));
    };
    inspect(STEPS, 'steps');
    inspect(PIECES, 'pieces');
    inspect(COURSES, 'courses');
    expect(missing).toEqual([]);
  });
});

test('setiap tautan punya tujuan sejak awal, juga yang masih tersembunyi', () => {
  expect([...html.matchAll(/<a\s[^>]*>/g)].map(([tag]) => tag).filter((tag) => !/\shref="[^"]+"/.test(tag))).toEqual([]);
});

test('setiap potongan dan hidangan punya relief 3D', () => {
  const names = [...PIECES.map((p) => p.relief), ...COURSES.flatMap((c) => c.dishes.map((d) => d.relief))];
  expect(names.filter((name) => !(name in reliefs))).toEqual([]);
});
