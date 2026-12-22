import { afterEach, describe, expect, test, vi } from 'vitest';
import manifest from '../src/content/house.json';
import { createRoomLoader } from '../src/three/house/rooms.js';

vi.mock('../src/three/house/room.js', () => ({ createRoom: async (plan) => plan }));

const BYTES = 2 * Math.max(...Object.values(manifest).map(({ offset, cols, rows }) => offset + cols * rows));
const answer = { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(BYTES) };

/** Jaringan tiruan: `failures` permintaan pertama gagal. */
function stubNetwork({ failures = 0 } = {}) {
  const network = vi.fn(async () => {
    if (network.mock.calls.length <= failures) throw new TypeError('Failed to fetch');
    return answer;
  });
  vi.stubGlobal('fetch', network);
  return network;
}
const createLoader = (options) => createRoomLoader({ base: '/', renderer: {}, modest: false, ...options });

describe('pemuat ruangan', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('berkas kedalaman yang dipakai bersama cukup diunduh sekali', async () => {
    const network = stubNetwork();
    const loadRoom = createLoader();
    await loadRoom({ name: 'facade' });
    await loadRoom({ name: 'lobby' });
    expect(network.mock.calls).toEqual([['/data/house.bin']]);
  });

  test('unduhan kedalaman yang gagal dicoba lagi pada permintaan berikutnya', async () => {
    const network = stubNetwork({ failures: 1 });
    const loadRoom = createLoader();
    const tall = { name: 'counter-tall', data: 'counter-tall' };
    await expect(loadRoom(tall)).rejects.toThrow('Failed to fetch');
    await expect(loadRoom(tall)).resolves.toMatchObject({ name: 'counter-tall' });
    expect(network).toHaveBeenCalledTimes(2);
  });

  test('foto yang lebih ringan hanya dipakai perangkat sederhana', async () => {
    stubNetwork();
    const corridor = { name: 'corridor', light: 'corridor-md' };
    expect(await createLoader({ modest: true })(corridor)).toMatchObject({ url: '/img/house/corridor-md.webp' });
    expect(await createLoader()(corridor)).toMatchObject({ url: '/img/house/corridor.webp' });
  });
});
