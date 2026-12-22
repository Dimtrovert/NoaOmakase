export const WIDE_FROM = 1.1; // rasio layar; sama dengan `max-aspect-ratio: 11/10` di CSS

/** Di layar lebar teks berada di samping gambar, di layar tegak di bawahnya. */
export const isWide = (aspect) => aspect > WIDE_FROM;
