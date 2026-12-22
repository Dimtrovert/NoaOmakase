/**
 * Tujuh babak satu malam. Nama hidangan mengikuti kartu menu cetak NOA;
 * dua hidangan tanpa nama resmi (yakimono dan shokuji) hanya digambarkan apa adanya.
 */
export const COURSES = [
  {
    key: 'zensai', kanji: '前菜', term: 'Zensai',
    meaning: { en: 'Appetizer', id: 'Pembuka' },
    title: { en: 'It opens with <em>a basket.</em>', id: 'Dibuka dengan <em>keranjang.</em>' },
    line: {
      en: 'Small plates around a single flower: straw-seared kinmedai, Amera tomato, crisp shirauo.',
      id: 'Piring-piring kecil mengitari setangkai bunga: kinmedai bakar jerami, tomat Amera, shirauo renyah.',
    },
    card: [
      { en: 'Kinmedai warayaki, nori sauce', id: 'Kinmedai warayaki, saus nori' },
      { en: 'Amera tomato, kaki sauce', id: 'Tomat Amera, saus kaki' },
      { en: 'Shirauo tempura, karasumi', id: 'Tempura shirauo, karasumi' },
    ],
    dishes: [{ relief: 'appetizer' }],
  },
  {
    key: 'mushimono', kanji: '蒸し物', term: 'Mushimono',
    meaning: { en: 'Steamed', id: 'Kukus' },
    title: { en: 'Abalone, <em>steamed.</em>', id: 'Abalon, <em>dikukus.</em>' },
    line: {
      en: 'Tender mushi awabi in a deep green sauce made from its own liver.',
      id: 'Mushi awabi yang empuk dalam saus hijau pekat dari hatinya sendiri.',
    },
    card: [{ en: 'Mushi awabi, kimo sauce', id: 'Mushi awabi, saus kimo' }],
    dishes: [{ relief: 'abalone', hot: true }],
  },
  {
    key: 'shinogi', kanji: '凌ぎ', term: 'Shinogi',
    meaning: { en: 'In between', id: 'Penyela' },
    title: { en: 'A warm <em>custard.</em>', id: 'Hangat dan <em>lembut.</em>' },
    line: {
      en: 'Chawanmushi with hairy crab and cod milt, set until it only just trembles.',
      id: 'Chawanmushi dengan kepiting kegani dan shirako ikan kod, dikukus sampai bergetar pelan.',
    },
    card: [{ en: 'Kegani and tarashirako chawanmushi', id: 'Chawanmushi kegani dan tarashirako' }],
    dishes: [{ relief: 'chawanmushi', hot: true }],
  },
  {
    key: 'yakimono', kanji: '焼物', term: 'Yakimono',
    meaning: { en: 'Grilled', id: 'Bakar' },
    title: { en: 'Then comes <em>the fire.</em>', id: 'Lalu <em>apinya.</em>' },
    line: {
      en: 'Fish grilled until the skin blisters, resting on rice under a painted porcelain lid.',
      id: 'Ikan dibakar sampai kulitnya menggelembung, beralas nasi di balik tutup porselen lukis.',
    },
    card: [{ en: 'Grilled fish over rice', id: 'Ikan bakar di atas nasi' }],
    dishes: [{ relief: 'fish', hot: true }],
  },
  {
    key: 'nigiri', kanji: '握り', term: 'Nigiri',
    meaning: { en: 'Sushi', id: 'Sushi' },
    title: { en: 'Piece <em>by piece.</em>', id: 'Satu <em>demi satu.</em>' },
    line: {
      en: 'Never a platter. Each one is made, glazed and handed over the moment it is ready.',
      id: 'Bukan sepiring penuh. Setiap potong dibentuk, dipoles, lalu disajikan saat itu juga.',
    },
    card: [
      { en: 'Akami', id: 'Akami' }, { en: 'Kinmedai', id: 'Kinmedai' },
      { en: 'Hotate', id: 'Hotate' }, { en: 'Uni', id: 'Uni' },
    ],
    dishes: [{ relief: 'akami' }, { relief: 'kinmedai' }, { relief: 'hotate' }, { relief: 'uni' }],
  },
  {
    key: 'shokuji', kanji: 'お食事', term: 'Shokuji',
    meaning: { en: 'Main', id: 'Utama' },
    title: { en: 'Before the end, <em>noodles.</em>', id: 'Sebelum usai, <em>mi.</em>' },
    line: {
      en: 'With grilled fish, and katsuobushi shaved so thin that it moves in the warm air.',
      id: 'Dengan ikan bakar dan katsuobushi yang diserut begitu tipis sampai bergerak oleh uap.',
    },
    card: [{ en: 'Noodles, grilled fish, katsuobushi', id: 'Mi, ikan bakar, katsuobushi' }],
    dishes: [{ relief: 'somen' }],
  },
  {
    key: 'kanmi', kanji: '甘味', term: 'Kanmi',
    meaning: { en: 'Dessert', id: 'Penutup' },
    title: { en: 'And something <em>sweet.</em>', id: 'Terakhir, yang <em>manis.</em>' },
    line: {
      en: 'NOA mont blanc on silver, then Japanese fruit and a bowl of matcha.',
      id: 'Mont blanc NOA di atas perak, lalu buah Jepang dan semangkuk matcha.',
    },
    card: [
      { en: 'NOA mont blanc', id: 'Mont blanc NOA' },
      { en: 'Japanese fruit, matcha', id: 'Buah Jepang, matcha' },
    ],
    dishes: [{ relief: 'montblanc' }, { relief: 'matcha' }],
  },
];
