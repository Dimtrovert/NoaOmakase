import { describe, expect, test } from 'vitest';
import { buildReservationMessage, previewReservationMessage, validateReservation, whatsappUrl } from '../src/lib/reservation.js';

const NOW = new Date('2026-12-22T12:00:00+07:00');
const valid = { name: 'Dewi', date: '2026-12-29', guests: '2', seating: 'counter', note: '' };

describe('validateReservation', () => {
  test('data lengkap lolos tanpa kesalahan', () => {
    expect(validateReservation(valid, NOW)).toEqual({});
  });

  test('nama wajib diisi dan tidak boleh hanya spasi', () => {
    expect(validateReservation({ ...valid, name: '   ' }, NOW)).toEqual({ name: 'name-required' });
  });

  test('nama yang terlalu panjang ditolak', () => {
    expect(validateReservation({ ...valid, name: 'a'.repeat(81) }, NOW)).toEqual({ name: 'name-long' });
  });

  test('tanggal wajib, tidak boleh lampau, tidak boleh Senin', () => {
    expect(validateReservation({ ...valid, date: '' }, NOW)).toEqual({ date: 'date-required' });
    expect(validateReservation({ ...valid, date: '2026-12-20' }, NOW)).toEqual({ date: 'date-past' });
    expect(validateReservation({ ...valid, date: '2026-12-28' }, NOW)).toEqual({ date: 'date-monday' });
  });

  test('hari ini masih boleh dipilih', () => {
    expect(validateReservation({ ...valid, date: '2026-12-22' }, NOW)).toEqual({});
  });

  test('jumlah tamu harus bilangan bulat 1 sampai 20', () => {
    for (const guests of ['0', '21', '2.5', 'dua', '']) {
      expect(validateReservation({ ...valid, guests }, NOW)).toEqual({ guests: 'guests-range' });
    }
  });

  test('pilihan tempat yang tidak dikenal ditolak', () => {
    expect(validateReservation({ ...valid, seating: 'atap' }, NOW)).toEqual({ seating: 'seating-unknown' });
  });
});

describe('buildReservationMessage', () => {
  test('bahasa Inggris, tanpa baris catatan bila kosong', () => {
    const message = buildReservationMessage(valid, 'en');
    expect(message).toContain('Dewi');
    expect(message).toContain('Tuesday, 29 December 2026');
    expect(message).toContain('Guests: 2');
    expect(message).toContain('Omakase counter');
    expect(message).not.toContain('Note');
  });

  test('bahasa Indonesia dengan catatan', () => {
    const message = buildReservationMessage({ ...valid, seating: 'private', note: 'Alergi kerang' }, 'id');
    expect(message).toContain('Selasa, 29 Desember 2026');
    expect(message).toContain('Ruang privat');
    expect(message).toContain('Catatan: Alergi kerang');
  });

  test('memotong spasi dan membatasi panjang catatan', () => {
    const message = buildReservationMessage({ ...valid, name: '  Dewi  ', note: 'x'.repeat(900) }, 'en');
    expect(message).toContain('Name: Dewi\n');
    expect(message.length).toBeLessThan(800);
  });
});

test('whatsappUrl mengamankan karakter khusus', () => {
  const url = whatsappUrl('Halo & selamat malam?\nBaris #2');
  expect(url).toBe('https://wa.me/628212228883?text=Halo%20%26%20selamat%20malam%3F%0ABaris%20%232');
  expect(new URL(url).searchParams.get('text')).toBe('Halo & selamat malam?\nBaris #2');
});

describe('pratinjau pesan', () => {
  test('kolom yang belum diisi tampil sebagai titik-titik, bukan galat', () => {
    const text = previewReservationMessage({ name: ' ', date: '', guests: '', seating: 'counter', note: '' }, 'id');
    expect(text).toContain('Nama: …');
    expect(text).toContain('Tanggal: …');
    expect(text).toContain('Jumlah tamu: …');
  });

  test('bila lengkap, sama persis dengan pesan yang dikirim', () => {
    const values = { name: 'Sari', date: '2027-01-05', guests: '2', seating: 'private', note: 'Alergi kacang' };
    expect(previewReservationMessage(values, 'en')).toBe(buildReservationMessage(values, 'en'));
  });
});

describe('reservasi untuk malam ini', () => {
  const tonight = { ...valid, date: '2026-12-22' };

  test('diterima selama NOA belum tutup', () => {
    expect(validateReservation(tonight, new Date('2026-12-22T22:30:00+07:00'))).toEqual({});
  });

  test('ditolak setelah NOA tutup', () => {
    expect(validateReservation(tonight, new Date('2026-12-22T23:10:00+07:00'))).toEqual({ date: 'date-past' });
  });
});
