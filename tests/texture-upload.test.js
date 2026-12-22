import { Texture } from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { uploadTexture } from '../src/three/shared/texture-upload.js';

class FakeBitmap {
  constructor(width, height, top = 0) {
    Object.assign(this, { width, height, top, closed: false });
  }

  close() { this.closed = true; }
}

/** Perender tiruan: mencatat apa yang dikirim ke GPU dan pada frame ke berapa. GPU-nya terputus setelah `lostAfter` kiriman. */
function createRenderer(clock, { lostAfter = Infinity } = {}) {
  const renderer = {
    properties: {},
    sent: [],
    initTexture: ({ source }) => send({ frame: clock.frame, whole: source.dataReady }),
    copyTextureToTexture: ({ image }, texture, _region, { y }) => send({
      frame: clock.frame, top: image.top, y, rows: image.height, mipmaps: texture.mipmapsAutoUpdate,
    }),
  };
  function send(entry) {
    renderer.sent.push(entry);
    if (renderer.sent.length === lostAfter) renderer.properties = {}; // seperti three.js setelah GPU kembali
  }
  return renderer;
}

describe('mengirim foto ke GPU', () => {
  const clock = { frame: 0 };
  let strips;
  beforeEach(() => {
    clock.frame = 0;
    strips = [];
    vi.stubGlobal('ImageBitmap', FakeBitmap);
    vi.stubGlobal('requestAnimationFrame', (run) => queueMicrotask(() => { clock.frame += 1; run(); }));
    vi.stubGlobal('createImageBitmap', async (_image, _x, top, width, rows) => {
      strips.push(new FakeBitmap(width, rows, top));
      return strips.at(-1);
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  test('foto kecil dikirim sekaligus', async () => {
    const renderer = createRenderer(clock);
    await uploadTexture(renderer, new Texture(new FakeBitmap(1000, 1000)));
    expect(renderer.sent).toEqual([{ frame: 1, whole: true }]);
  });

  test('foto besar dikirim per lajur: satu lajur per frame, tanpa celah, mipmap dibuat sekali di akhir', async () => {
    const renderer = createRenderer(clock);
    const texture = new Texture(new FakeBitmap(2880, 1623));
    await uploadTexture(renderer, texture);
    const [place, ...lanes] = renderer.sent;
    expect(place.whole).toBe(false); // hanya menyiapkan tempatnya
    expect(new Set(renderer.sent.map(({ frame }) => frame)).size).toBe(renderer.sent.length);
    expect(lanes.map(({ top, y }) => top === y)).not.toContain(false);
    expect(lanes.reduce((next, { y, rows }) => (y === next ? next + rows : NaN), 0)).toBe(1623);
    expect(lanes.map(({ mipmaps }) => mipmaps)).toEqual(lanes.map((_, i) => i === lanes.length - 1));
    expect(strips.every(({ closed }) => closed)).toBe(true);
    expect(texture.source.dataReady).toBe(true);
  });

  test('GPU terputus di tengah pengiriman: sisa lajurnya tidak dikirim', async () => {
    const renderer = createRenderer(clock, { lostAfter: 3 });
    await expect(uploadTexture(renderer, new Texture(new FakeBitmap(2880, 1623)))).rejects.toThrow('GPU');
    expect(renderer.sent).toHaveLength(3);
    expect(strips.every(({ closed }) => closed)).toBe(true);
  });

  test('gambar biasa di browser lama dikirim sekaligus', async () => {
    const renderer = createRenderer(clock);
    await uploadTexture(renderer, new Texture({ width: 2880, height: 1623 }));
    expect(renderer.sent).toEqual([{ frame: 1, whole: true }]);
  });
});
