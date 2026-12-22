/**
 * Enam nigiri dari foto asli NOA.
 * ground = warna halaman, glow = cahaya di belakang potongan, ink = warna teks.
 */
export const PIECES = [
  {
    key: 'akami', relief: 'akami', kanji: '赤身', name: 'Akami', ground: '#e9dcc0', glow: '#fff6df', ink: 'dark',
    meaning: { en: 'Lean bluefin tuna', id: 'Tuna sirip biru, bagian tanpa lemak' },
    line: {
      en: 'The heart of the honmaguro. No marbling to hide behind, only a deep, clean flavour.',
      id: 'Jantung honmaguro. Tanpa lemak yang menutupi, hanya rasa yang dalam dan bersih.',
    },
  },
  {
    key: 'kinmedai', relief: 'kinmedai', kanji: '金目鯛', name: 'Kinmedai', ground: '#17302a', glow: '#4d7a68', ink: 'light',
    meaning: { en: 'Golden eye snapper', id: 'Kakap mata emas' },
    line: {
      en: 'Served with its red skin on, scored and seared until it turns fragrant.',
      id: 'Disajikan dengan kulit merahnya, digurat lalu dibakar sampai harum.',
    },
  },
  {
    key: 'hotate', relief: 'hotate', kanji: '帆立', name: 'Hotate', ground: '#8f141b', glow: '#d8443a', ink: 'light',
    meaning: { en: 'Scallop', id: 'Kerang kampak' },
    line: {
      en: 'One soft, pale slice, folded over the rice and left almost entirely alone.',
      id: 'Seiris lembut berwarna pucat, menyelimuti nasi dan nyaris tidak diapa-apakan.',
    },
  },
  {
    key: 'kasugodai', relief: 'kasugodai', kanji: '春子', name: 'Kasugodai', ground: '#d9aba0', glow: '#fbe3da', ink: 'dark',
    meaning: { en: 'Young sea bream', id: 'Ikan tai muda' },
    line: {
      en: 'Delicate in texture, with a clean, subtle sweetness.',
      id: 'Teksturnya halus, manisnya bersih dan samar.',
    },
  },
  {
    key: 'iwashi', relief: 'iwashi', kanji: '鰯', name: 'Iwashi', ground: '#1d3347', glow: '#5f86a3', ink: 'light',
    meaning: { en: 'Sardine', id: 'Ikan sarden' },
    line: {
      en: 'At its seasonal best: delicate, rich, and prepared to reveal its depth of flavour.',
      id: 'Di puncak musimnya: halus, gurih, dan diolah untuk mengeluarkan kedalaman rasanya.',
    },
  },
  {
    key: 'uni', relief: 'uni', kanji: '雲丹', name: 'Uni', ground: '#dd9a2c', glow: '#ffdf97', ink: 'dark',
    meaning: { en: 'Sea urchin', id: 'Landak laut' },
    line: {
      en: 'Auction-grade, from Toyosu. Delicately sweet, creamy, and rich with the taste of the sea.',
      id: 'Kelas lelang, dari Toyosu. Manis lembut, creamy, dan kaya rasa laut.',
    },
  },
];
