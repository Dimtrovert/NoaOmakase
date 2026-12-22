/** Memberi browser satu frame untuk bernapas di antara pekerjaan berat. */
export const nextFrame = () => new Promise((resolve) => { requestAnimationFrame(() => resolve()); });

let queue = Promise.resolve();

/** Menjalankan pekerjaan berat bergiliran, paling banyak satu per frame, supaya gulir tetap halus. */
export function inTurn(task) {
  const turn = queue.then(nextFrame).then(task);
  queue = turn.catch(() => {}); // galatnya tetap sampai ke pemanggil lewat `turn`
  return turn;
}
