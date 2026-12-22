const MAGIC = 0x4e4f4131;
const FLOATS_PER_GRAIN = 9;

/** Membaca hasil tools/bake-rice.mjs. */
export async function loadNigiriData(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Data nigiri gagal dimuat (${response.status})`);
  return parseNigiriData(await response.arrayBuffer());
}

export function parseNigiriData(buffer) {
  const [magic, grainCount, vertexCount, netaCount] = new Uint32Array(buffer, 0, 4);
  if (magic !== MAGIC) throw new Error('Format data nigiri tidak dikenal');
  const floats = new Float32Array(buffer, 16, grainCount * FLOATS_PER_GRAIN);
  const lightOffset = 16 + floats.byteLength;
  const grainLight = new Uint8Array(buffer, lightOffset, grainCount * vertexCount * 4);
  const netaLight = new Uint8Array(buffer, lightOffset + grainLight.length, netaCount * 2);
  const grains = Array.from({ length: grainCount }, (_, i) => {
    const o = i * FLOATS_PER_GRAIN;
    return {
      position: floats.slice(o, o + 3),
      quaternion: floats.slice(o + 3, o + 7),
      scale: floats[o + 7],
      variant: floats[o + 8],
    };
  });
  return { grains, grainCount, vertexCount, grainLight, netaLight };
}
