import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { EVENTS } from '../src/content/facts.js';
import { activeEvent } from '../src/lib/events.js';
import { parseIsoDate } from '../src/lib/hours.js';

test('pengumuman Uni Edition tampil sampai malam 25 Desember WIB', () => {
  expect(activeEvent(new Date('2026-12-22T10:00:00+07:00'))?.id).toBe('uni-edition-2026');
  expect(activeEvent(new Date('2026-12-25T22:59:00+07:00'))?.id).toBe('uni-edition-2026');
});

test('pengumuman hilang sendiri setelah acaranya selesai', () => {
  expect(activeEvent(new Date('2026-12-25T23:00:00+07:00'))).toBeNull();
  expect(activeEvent(new Date('2027-01-10T10:00:00+07:00'))).toBeNull();
});

test('setiap acara lengkap dalam dua bahasa, bertanggal, dan fotonya ada', () => {
  EVENTS.forEach((event) => {
    ['ledge', 'title', 'line', 'alt'].forEach((part) => {
      expect(event[part].en, `${event.id}.${part}.en`).toBeTruthy();
      expect(event[part].id, `${event.id}.${part}.id`).toBeTruthy();
    });
    expect(parseIsoDate(event.date)).not.toBeNull();
    expect(existsSync(new URL(`../public/img/photo/${event.photo}-sm.webp`, import.meta.url))).toBe(true);
  });
});
