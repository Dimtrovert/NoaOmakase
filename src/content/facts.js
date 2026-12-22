/**
 * Semua fakta NOA yang mungkin berubah ada di berkas ini.
 * Sumber: Linktree dan unggahan resmi @noaomakase (dibaca Desember 2026).
 */
export const WHATSAPP_NUMBER = '628212228883';

/** 0 = Minggu … 6 = Sabtu. Jam dalam WIB, dihitung dalam menit. */
export const OPENING = {
  days: [0, 2, 3, 4, 5, 6],
  opensAt: 17 * 60 + 30,
  closesAt: 23 * 60,
};

export const GUEST_LIMIT = 20;

/**
 * Pengumuman acara, tampil di bilah bawah dan di samping formulir.
 * Yang tampil adalah acara pertama yang belum melewati `until`; sesudahnya hilang sendiri.
 * `photo` = nama berkas di public/img/photo tanpa akhiran "-sm.webp".
 */
export const EVENTS = [
  {
    id: 'uni-edition-2026',
    date: '2026-12-25',
    until: '2026-12-25T23:00:00+07:00',
    photo: 'uni-christmas',
    ledge: { en: '25 December, one night only: The Uni Edition', id: '25 Desember, satu malam saja: The Uni Edition' },
    title: { en: 'Christmas at NOA: The Uni Edition', id: 'Natal di NOA: The Uni Edition' },
    line: {
      en: '25 December 2026, one night only. A special menu of auction-grade uni, with limited seating.',
      id: '25 Desember 2026, satu malam saja. Menu khusus uni kelas lelang dengan tempat terbatas.',
    },
    alt: { en: 'Boxes of uni on a red lacquer tray with pine branches', id: 'Kotak-kotak uni di atas nampan lak merah dengan ranting pinus' },
  },
];
