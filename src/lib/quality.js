const LOW_MEMORY_GB = 4;
const SUPERSAMPLE = 1.5; // layar biasa tetap digambar lebih rapat supaya garis kaca halus

/** Menentukan ketajaman gambar awal; stage.js menurunkannya lagi bila perlu. */
export function detectQuality() {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const modest = touch || (navigator.deviceMemory ?? 8) <= LOW_MEMORY_GB;
  const cap = modest ? 1.75 : 2;
  return {
    modest,
    pixelRatio: Math.min(Math.max(window.devicePixelRatio || 1, modest ? 1 : SUPERSAMPLE), cap),
    minPixelRatio: Math.min(window.devicePixelRatio || 1, modest ? 0.8 : 1),
    reflection: modest ? { width: 640, height: 640, samples: 0 } : { width: 1440, height: 810, samples: 4 },
  };
}

export function hasWebGL() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}
