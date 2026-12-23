const LOW_MEMORY_GB = 4;
const MAX_PIXEL_RATIO = 2;
const SUPERSAMPLE = 1.5; // layar biasa tetap digambar lebih rapat supaya garis kaca halus

/** Menentukan ketajaman gambar awal; stage.js menurunkannya lagi bila perlu. */
export function detectQuality() {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const modest = touch || (navigator.deviceMemory ?? 8) <= LOW_MEMORY_GB;
  return {
    modest,
    pixelRatio: Math.min(Math.max(window.devicePixelRatio || 1, modest ? 1 : SUPERSAMPLE), MAX_PIXEL_RATIO),
    minPixelRatio: Math.min(window.devicePixelRatio || 1, modest ? 0.8 : 1),
    reflection: modest ? { width: 640, height: 640, samples: 0 } : { width: 1440, height: 810, samples: 4 },
  };
}

/** Penggambar yang memakai prosesor, bukan kartu grafis. Browser tidak selalu menandainya sendiri. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render|software/i;
const MASKED = 'WebKit WebGL'; // Chrome dan Safari menyembunyikan nama aslinya di balik ini

function rendererName(gl) {
  const name = gl.getParameter(gl.RENDERER);
  if (name !== MASKED) return name;
  const details = gl.getExtension('WEBGL_debug_renderer_info');
  return details ? gl.getParameter(details.UNMASKED_RENDERER_WEBGL) : name;
}

/**
 * Adegan 3D hanya untuk perangkat berkartu grafis. Tanpa itu satu gambar memakan seperempat detik dan seluruh
 * halaman ikut tersendat, jadi pengunjungnya mendapat versi foto.
 */
export function canDraw3D() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    return Boolean(gl) && !SOFTWARE.test(rendererName(gl));
  } catch {
    return false;
  }
}
