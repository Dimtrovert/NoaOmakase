import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { clock, FACTS_TEXT, fillFacts, prettyPhone } from '../src/lib/facts-text.js';

describe('fakta sebagai teks', () => {
  test('jam ditulis dengan titik di halaman dan titik dua untuk mesin pencari', () => {
    expect(clock(17 * 60 + 30)).toBe('17.30');
    expect(clock(9 * 60 + 5, ':')).toBe('09:05');
  });

  test('nomor telepon dikelompokkan seperti di Linktree NOA', () => {
    expect(prettyPhone('628212228883')).toBe('+62 821 2228 883');
  });

  test('penanda di HTML diisi dari facts.js', () => {
    expect(fillFacts('Buka {{opens}} sampai {{closes}}')).toBe('Buka 17.30 sampai 23.00');
  });

  test('penanda yang salah ketik menggagalkan build, bukan tampil di halaman', () => {
    expect(() => fillFacts('{{opnes}}')).toThrow(/opnes/);
  });

  test('semua penanda di halaman dikenal', () => {
    const dir = new URL('../src/sections/', import.meta.url);
    const html = [new URL('../index.html', import.meta.url), ...readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => new URL(f, dir))]
      .map((file) => readFileSync(file, 'utf8')).join('');
    const names = [...html.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(5);
    expect(names.filter((name) => !(name in FACTS_TEXT))).toEqual([]);
  });
});
