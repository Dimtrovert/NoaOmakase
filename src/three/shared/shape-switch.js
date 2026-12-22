/**
 * Memilih satu dari dua bahan menurut bentuk layar: 'wide' bila rasionya lebih dari `wideFrom`, selain itu 'tall'.
 * `load(bentuk)` memuat bahannya, dan baru dipanggil saat bentuk itu dibutuhkan; `show(bahan, bentuk)` memasangnya.
 * Hasil `fit(rasio)` true bila bahannya berganti. Sampai yang baru siap, yang lama tetap terpasang.
 */
export function createShapeSwitch({ wideFrom, load, show }) {
  const loading = {};
  let shown = null;
  let wanted = null;

  return async function fit(aspect) {
    const shape = aspect > wideFrom ? 'wide' : 'tall';
    wanted = shape;
    if (shown === shape) return false;
    loading[shape] ??= load(shape);
    let ready;
    try {
      ready = await loading[shape];
    } catch (error) {
      loading[shape] = null; // dicoba lagi saat ukuran layar berubah lagi
      throw error;
    }
    if (shape !== wanted) return false; // layarnya sudah diputar kembali
    show(ready, shape);
    shown = shape;
    return true;
  };
}
