import { describe, expect, test } from 'vitest';
import { getOpeningStatus, isClosedDate, jakartaParts, toIsoDate } from '../src/lib/hours.js';

const wib = (text) => new Date(`${text}+07:00`);

describe('jakartaParts', () => {
  test('membaca hari dan jam menurut WIB, bukan zona waktu komputer pengunjung', () => {
    // 24 Des 2026 pukul 23.30 UTC sudah tanggal 25 di Jakarta
    expect(jakartaParts(new Date('2026-12-24T23:30:00Z'))).toMatchObject({ year: 2026, month: 12, day: 25, weekday: 5, minutes: 390 });
  });
});

describe('getOpeningStatus', () => {
  test('buka antara 17.30 dan 23.00', () => {
    expect(getOpeningStatus(wib('2026-12-22T17:30:00')).state).toBe('open');
    expect(getOpeningStatus(wib('2026-12-22T22:59:00')).state).toBe('open');
  });

  test('sebelum jam buka menunjukkan buka hari ini', () => {
    expect(getOpeningStatus(wib('2026-12-22T17:29:00'))).toEqual({ state: 'later-today', nextWeekday: 2 });
  });

  test('setelah tutup menunjuk hari buka berikutnya', () => {
    expect(getOpeningStatus(wib('2026-12-22T23:00:00'))).toEqual({ state: 'closed', nextWeekday: 3 });
  });

  test('Minggu malam setelah tutup melompati Senin', () => {
    expect(getOpeningStatus(wib('2026-12-27T23:30:00'))).toEqual({ state: 'closed', nextWeekday: 2 });
  });

  test('Senin selalu tutup', () => {
    expect(getOpeningStatus(wib('2026-12-28T19:00:00'))).toEqual({ state: 'closed', nextWeekday: 2 });
  });
});

describe('isClosedDate', () => {
  test('Senin tutup, hari lain buka', () => {
    expect(isClosedDate('2026-12-28')).toBe(true);
    expect(isClosedDate('2026-12-29')).toBe(false);
    expect(isClosedDate('2026-12-27')).toBe(false);
  });

  test('tanggal yang tidak sah dianggap tutup', () => {
    expect(isClosedDate('bukan-tanggal')).toBe(true);
    expect(isClosedDate('2026-02-31')).toBe(true);
  });
});

test('toIsoDate memakai tanggal Jakarta', () => {
  expect(toIsoDate(new Date('2026-12-31T18:00:00Z'))).toBe('2027-01-01');
});
