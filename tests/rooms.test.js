import { Object3D, Vector3 } from 'three';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { chainRooms, createRoomLoader, fitRooms } from '../src/three/house/rooms.js';

vi.mock('../src/three/house/room.js', () => ({ createRoom: async (plan) => plan }));

/** Jaringan tiruan: `failures` permintaan pertama gagal. */
function stubNetwork({ failures = 0 } = {}) {
  const network = vi.fn(async () => {
    if (network.mock.calls.length <= failures) throw new TypeError('Failed to fetch');
    return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) };
  });
  vi.stubGlobal('fetch', network);
  return network;
}
const createLoader = (options) => createRoomLoader({ base: '/', renderer: {}, modest: false, ...options });

describe('pemuat ruangan', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('tiap ruangan mengunduh kedalamannya sendiri saja', async () => {
    const network = stubNetwork();
    const room = await createLoader()({ name: 'lobby-tall' });
    expect(network.mock.calls).toEqual([['/data/house/lobby-tall.bin']]);
    expect(room).toMatchObject({ url: '/img/house/lobby-tall.webp', nearUrl: '/img/house/lobby-tall-near.webp', entry: { width: 1440 } });
  });

  test('unduhan kedalaman yang gagal dicoba lagi pada permintaan berikutnya', async () => {
    const network = stubNetwork({ failures: 1 });
    const loadRoom = createLoader();
    await expect(loadRoom({ name: 'counter-tall' })).rejects.toThrow('Failed to fetch');
    await expect(loadRoom({ name: 'counter-tall' })).resolves.toMatchObject({ name: 'counter-tall' });
    expect(network).toHaveBeenCalledTimes(2);
  });

  test('foto yang lebih ringan hanya dipakai perangkat sederhana', async () => {
    stubNetwork();
    const corridor = { name: 'corridor', light: 'corridor-md' };
    expect(await createLoader({ modest: true })(corridor)).toMatchObject({ url: '/img/house/corridor-md.webp' });
    expect(await createLoader()(corridor)).toMatchObject({ url: '/img/house/corridor.webp' });
  });
});

describe('susunan ruangan', () => {
  const door = new Vector3(0, 0, -5);
  /** Ruangan tiruan yang jalannya selalu lurus ke depan sejauh `ahead` meter. */
  const createHall = (ahead, opening) => ({ mesh: new Object3D(), opening, pointAt: () => new Vector3(0, 0, -ahead) });

  test('tiap ruangan berada di depan ruangan sebelumnya', () => {
    const rooms = { lobby: createHall(4, { x: 0, y: 0, walk: 0.5 }), corridor: createHall(10), counter: createHall(3) };
    const { lobby, corridor, counter } = chainRooms(rooms, door);
    expect(corridor.z).toBeCloseTo(lobby.z - 2);
    expect(counter.z).toBeLessThan(corridor.z);
    expect(rooms.counter.mesh.position.z).toBe(counter.z);
  });

  test('foto lobi berganti: ruangan sesudahnya ikut pindah ke jalan yang baru', () => {
    const rooms = { lobby: createHall(4, { x: 0, y: 0, walk: 0.5 }), corridor: createHall(10), counter: createHall(3) };
    const before = chainRooms(rooms, door);
    rooms.lobby = createHall(6, { x: 0, y: 0, walk: 0.5 });
    expect(chainRooms(rooms, door).counter.z).toBeCloseTo(before.counter.z - 1);
  });
});

describe('bentuk layar berganti', () => {
  afterEach(() => vi.restoreAllMocks());

  test('foto yang gagal diunduh tidak menahan ruangan lain', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const arrange = vi.fn();
    await fitRooms({ lobby: { fit: async () => true }, counter: { fit: async () => { throw new TypeError('Failed to fetch'); } } }, 0.46, arrange);
    expect(arrange).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledTimes(1);
  });

  test('ruangan disusun ulang begitu satu foto berganti, tanpa menunggu yang lain', async () => {
    const arrange = vi.fn();
    fitRooms({ lobby: { fit: async () => true }, counter: { fit: () => new Promise(() => {}) } }, 0.46, arrange);
    await vi.waitFor(() => expect(arrange).toHaveBeenCalledTimes(1));
  });

  test('tidak ada yang disusun ulang bila fotonya tetap', async () => {
    const arrange = vi.fn();
    await fitRooms({ lobby: { fit: async () => false }, counter: { fit: async () => false } }, 1.6, arrange);
    expect(arrange).not.toHaveBeenCalled();
  });
});
