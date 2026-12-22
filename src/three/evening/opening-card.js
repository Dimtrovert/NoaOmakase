import { Vector3 } from 'three';

/** Kartu menu pada foto pembuka, dalam piksel foto: dua sudut atasnya, dan titik tepi panjangnya masuk ke serbet. */
const PRINTED = { topLeft: [121, 909], topRight: [620, 645], foldLeft: [354, 1141], foldRight: [880, 877] };
const PULLED = 0.18; // kartu ditarik sejauh ini (bagian panjangnya) sebelum terangkat; lebih jauh akan menabrak header

const between = (a, b) => a.clone().add(b).multiplyScalar(0.5);

/** Kartu itu sebagai persegi panjang di ruang foto: lebar, arah panjang, dan bagian yang tampak di luar serbet. */
export function readCard(pointAt) {
  const [topLeft, topRight, foldLeft, foldRight] = Object.values(PRINTED).map(([x, y]) => pointAt(x, y));
  const top = between(topLeft, topRight);
  const fold = between(foldLeft, foldRight);
  const width = topRight.clone().sub(topLeft).add(foldRight).sub(foldLeft).multiplyScalar(0.5);
  const along = fold.clone().sub(top);
  along.addScaledVector(width, -along.dot(width) / width.lengthSq()); // tegak lurus terhadap lebarnya
  const visible = along.length();
  return { top, width, along: along.normalize(), visible, middle: between(top, fold) };
}

/**
 * Sudut kartu di layar (0 sampai 1, searah jarum jam dari kiri atas) setelah ditarik sejauh `slide`,
 * dan bagian panjangnya yang masih tertutup serbet. `ratio` = tinggi kartu dibanding lebarnya.
 */
export function cardCorners({ top, width, along, visible }, { slide, ratio, camera }) {
  const length = width.length() * ratio;
  const pulled = slide * PULLED * length;
  const corner = (side, end) => {
    const { x, y } = new Vector3().copy(top).addScaledVector(width, side).addScaledVector(along, end * length - pulled).project(camera);
    return [x / 2 + 0.5, 0.5 - y / 2];
  };
  return {
    corners: [corner(-0.5, 0), corner(0.5, 0), corner(0.5, 1), corner(-0.5, 1)],
    hidden: Math.max(0, 1 - (visible + pulled) / length),
  };
}
