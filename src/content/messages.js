import { FACTS_TEXT } from '../lib/facts-text.js';

const { opens, closes, guestLimit } = FACTS_TEXT;

/** Teks yang disusun oleh JavaScript. */
export const WEEKDAYS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  id: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
};

export const STATUS = {
  open: { en: `Open now until ${closes}`, id: `Buka sampai ${closes}` },
  'later-today': { en: `Opens today at ${opens}`, id: `Buka hari ini pukul ${opens}` },
  closed: { en: `Closed now, opens {day} at ${opens}`, id: `Sedang tutup, buka {day} pukul ${opens}` },
};

export const FORM_ERRORS = {
  'name-required': { en: 'Please enter the name for the reservation.', id: 'Isi nama untuk reservasi.' },
  'name-long': { en: 'Please use a shorter name.', id: 'Gunakan nama yang lebih singkat.' },
  'date-required': { en: 'Choose a date.', id: 'Pilih tanggal.' },
  'date-past': { en: 'That evening has passed. Choose a later date.', id: 'Malam itu sudah lewat. Pilih tanggal sesudahnya.' },
  'date-monday': { en: 'NOA is closed on Mondays. Choose another day.', id: 'NOA tutup setiap Senin. Pilih hari lain.' },
  'guests-range': { en: `Enter between 1 and ${guestLimit} guests.`, id: `Isi antara 1 sampai ${guestLimit} tamu.` },
  'seating-unknown': { en: 'Choose the counter or private dining.', id: 'Pilih konter atau ruang privat.' },
};

export const FORM_STATUS = {
  invalid: { en: 'Some details still need attention.', id: 'Masih ada yang perlu dilengkapi.' },
  sent: { en: 'WhatsApp is open in a new tab. Press send to finish.', id: 'WhatsApp terbuka di tab baru. Tekan kirim untuk menyelesaikan.' },
  blocked: { en: 'Your browser blocked the new tab. Open WhatsApp here', id: 'Browser memblokir tab baru. Buka WhatsApp di sini' },
};

export const UNI_BOXES = [
  { photo: 'uni-82', alt: { en: 'Tray of uni with yellow tag number 82', id: 'Kotak uni dengan label kuning nomor 82' } },
  { photo: 'uni-68', alt: { en: 'Blue-edged box of uni from Hokkaido, tag number 68', id: 'Kotak uni Hokkaido bertepi biru, label nomor 68' } },
  { photo: 'uni-88', alt: { en: 'Box of uni with white tag number 88', id: 'Kotak uni dengan label putih nomor 88' } },
  { photo: 'uni-80', alt: { en: 'Wooden box of deep orange uni, tag number 80', id: 'Kotak kayu berisi uni jingga tua, label nomor 80' } },
  { photo: 'uni-12', alt: { en: 'Wooden box of golden uni, tag number 12', id: 'Kotak kayu berisi uni keemasan, label nomor 12' } },
];
