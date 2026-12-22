import manifest from '../../content/reliefs.json';

let pending = null;

/** Semua peta kedalaman ada dalam satu berkas, cukup diunduh sekali untuk semua bab. */
export function loadReliefDepths(base) {
  pending ??= fetch(`${base}data/reliefs.bin`).then(async (response) => {
    if (!response.ok) throw new Error(`Relief gagal dimuat (${response.status})`);
    const depths = new Uint16Array(await response.arrayBuffer());
    return Object.fromEntries(Object.entries(manifest).map(([name, entry]) => [
      name,
      { ...entry, name, depths: depths.subarray(entry.offset, entry.offset + entry.cols * entry.rows) },
    ]));
  }).catch((error) => { pending = null; throw error; });
  return pending;
}
