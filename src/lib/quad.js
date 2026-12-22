const DIGITS = 9; // CSS tidak menerima angka berpangkat yang terlalu panjang di semua browser

/**
 * Transform CSS (dengan `transform-origin: 0 0`) yang memasang kotak `width`×`height` tepat pada empat sudut.
 * `corners` = [x, y] searah jarum jam dari kiri atas. Memakai pemetaan proyektif, jadi perspektifnya ikut benar.
 */
export function quadTransform({ width, height }, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const right = { x: x1 - x2, y: y1 - y2 };
  const bottom = { x: x3 - x2, y: y3 - y2 };
  const skew = { x: x0 - x1 + x2 - x3, y: y0 - y1 + y2 - y3 };
  const area = right.x * bottom.y - bottom.x * right.y;
  const g = (skew.x * bottom.y - bottom.x * skew.y) / area;
  const h = (right.x * skew.y - skew.x * right.y) / area;
  const across = [x1 - x0 + g * x1, y1 - y0 + g * y1, 0, g].map((value) => value / width);
  const down = [x3 - x0 + h * x3, y3 - y0 + h * y3, 0, h].map((value) => value / height);
  const values = [...across, ...down, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${values.map((value) => Number(value.toFixed(DIGITS))).join(',')})`;
}
