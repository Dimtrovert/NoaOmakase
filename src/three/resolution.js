const SLOW_FRAME_MS = 23;
const SAMPLE_FRAMES = 50;
const STEP = 0.8;

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

/** Bila gambar tersendat, ketajaman diturunkan sedikit demi sedikit sampai batas terendah. */
export function createResolution({ pixelRatio, minPixelRatio }) {
  let ratio = pixelRatio;
  let sample = [];

  return {
    get ratio() { return ratio; },
    /** Mencatat lama satu frame (detik); menghasilkan true bila ketajaman baru saja diturunkan. */
    watch(seconds) {
      sample = [...sample, seconds * 1000];
      if (sample.length < SAMPLE_FRAMES) return false;
      const usual = median(sample); // nilai tengah, supaya satu jeda sesaat tidak dianggap lambat
      sample = [];
      if (usual < SLOW_FRAME_MS || ratio <= minPixelRatio) return false;
      ratio = Math.max(minPixelRatio, ratio * STEP);
      return true;
    },
  };
}
