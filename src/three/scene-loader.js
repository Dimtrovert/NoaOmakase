import { showPhoto, showScene } from '../lib/picture.js';

const RETRY_AFTER_MS = 5_000;
const MAX_ATTEMPTS = 3;

/** Shader disiapkan di muka, termasuk versi untuk pantulan kaca, supaya gulir tidak tersendat. */
async function compile(renderer, { scene, camera, reflection, overlay }) {
  if (reflection) {
    renderer.setRenderTarget(reflection);
    renderer.compile(scene, camera);
    renderer.setRenderTarget(null);
  }
  await renderer.compileAsync(scene, camera);
  if (overlay) await renderer.compileAsync(overlay.scene, overlay.camera);
}

/** Memuat adegan tiap bab, mencoba lagi bila gagal, dan memuat ulang bila perangkat mengosongkan memori GPU. */
export function createSceneLoader({ renderer, context, size, pointer }) {
  let generation = 0; // bertambah setiap GPU terputus; muatan dari generasi lama diabaikan

  async function build(entry, born) {
    const actor = await entry.create(context);
    actor.resize(size);
    actor.update({ progress: entry.chapter.shown, time: 0, dt: 0, pointer });
    await compile(renderer, actor);
    if (born !== generation) return;
    actor.resize(size); // ukuran layar bisa berubah selagi memuat
    entry.actor = actor;
    showScene(entry.chapter.section);
  }

  function retreat(entry, born, error) {
    if (born !== generation) return; // kegagalan muatan lama; bab ini sudah dimuat ulang
    const { section } = entry.chapter;
    showPhoto(section);
    console.error(`Bab 3D "${section.id}" gagal dimuat, foto ditampilkan sebagai gantinya.`, error);
    entry.failures += 1;
    if (entry.failures >= MAX_ATTEMPTS) return;
    setTimeout(() => { if (born === generation) entry.loading = null; }, RETRY_AFTER_MS);
  }

  function load(entry) {
    const born = generation;
    entry.loading ??= build(entry, born).catch((error) => retreat(entry, born, error));
    return entry.loading;
  }

  /** Semua bab memakai foto sampai adegannya selesai dimuat ulang. */
  function forget(entries) {
    generation += 1;
    entries.forEach((entry) => {
      Object.assign(entry, { actor: null, loading: null, failures: 0 });
      showPhoto(entry.chapter.section);
    });
  }

  return { load, forget };
}
