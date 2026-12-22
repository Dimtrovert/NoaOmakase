import { Texture, Vector2 } from 'three';
import { inTurn } from '../../lib/idle.js';

const AT_ONCE = 2_000_000; // piksel; foto sampai sebesar ini terkirim dalam satu frame tanpa terasa
const STRIP = 900_000; // piksel per lajur

/** Mengirim foto ke GPU pada gilirannya. Foto besar dikirim per lajur, satu lajur per frame, supaya gulir tidak tersendat. */
export async function uploadTexture(renderer, texture) {
  const { image, source } = texture;
  const { width, height } = image;
  if (width * height <= AT_ONCE || typeof ImageBitmap === 'undefined' || !(image instanceof ImageBitmap)) {
    await inTurn(() => renderer.initTexture(texture));
    return;
  }
  source.dataReady = false; // siapkan tempatnya dulu, tanpa isi
  await inTurn(() => renderer.initTexture(texture));
  source.dataReady = true;
  const { properties } = renderer; // three.js membuat yang baru setelah GPU terputus
  const rows = Math.ceil(STRIP / width);
  for (let top = 0; top < height; top += rows) {
    const strip = new Texture(await createImageBitmap(image, 0, top, width, Math.min(rows, height - top), { premultiplyAlpha: 'none' }));
    try {
      await inTurn(() => {
        if (renderer.properties !== properties) throw new Error('GPU terputus selagi foto dikirim.');
        texture.mipmapsAutoUpdate = top + rows >= height; // cukup sekali, setelah lajur terakhir
        renderer.copyTextureToTexture(strip, texture, null, new Vector2(0, top));
      });
    } finally {
      strip.image.close();
    }
  }
}
