import { ClampToEdgeWrapping, ImageBitmapLoader, LinearFilter, SRGBColorSpace, Texture, TextureLoader } from 'three';
import { uploadTexture } from './texture-upload.js';

const MAX_ANISOTROPY = 8;
const FLIPPED = { imageOrientation: 'flipY', premultiplyAlpha: 'none' };

/** Safari lama mengabaikan pilihan `flipY`; diperiksa sekali dengan gambar dua piksel. */
async function detectFlip() {
  if (typeof createImageBitmap === 'undefined') return false;
  try {
    const pixels = new ImageData(new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 255]), 1, 2);
    const context = new OffscreenCanvas(1, 2).getContext('2d');
    context.drawImage(await createImageBitmap(pixels, FLIPPED), 0, 0);
    return context.getImageData(0, 0, 1, 1).data[2] === 255;
  } catch {
    return false; // browser lama: pakai jalur <img> biasa
  }
}
let canFlip;

/** Gambar diurai di luar utas utama, jadi gulir tidak tersendat saat sebuah bab dimuat. */
async function readTexture(url) {
  canFlip ??= detectFlip();
  if (!(await canFlip)) return new TextureLoader().loadAsync(url);
  const texture = new Texture(await new ImageBitmapLoader().setOptions(FLIPPED).loadAsync(url));
  texture.flipY = false;
  texture.needsUpdate = true;
  return texture;
}

/** Memuat foto dan mengirimnya ke GPU pada gilirannya sendiri. */
export async function loadPhoto(url, renderer, { colorSpace = SRGBColorSpace, wrapping = ClampToEdgeWrapping, mipmaps = true } = {}) {
  const texture = await readTexture(url);
  texture.colorSpace = colorSpace;
  texture.wrapS = wrapping;
  texture.wrapT = wrapping;
  if (!mipmaps) Object.assign(texture, { generateMipmaps: false, minFilter: LinearFilter });
  texture.anisotropy = Math.min(MAX_ANISOTROPY, renderer.capabilities.getMaxAnisotropy());
  await uploadTexture(renderer, texture);
  return texture;
}
