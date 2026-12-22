/** Satu sapuan: setiap titik dinaikkan bila tetangga yang sudah dilewati jauh lebih tinggi. */
function sweep(heights, cols, step, direction) {
  const inRow = (x) => x >= 0 && x < cols;
  for (let n = 0; n < heights.length; n++) {
    const i = direction > 0 ? n : heights.length - 1 - n;
    const x = i % cols;
    const row = i - direction * cols;
    let height = heights[i];
    if (inRow(x - direction)) height = Math.max(height, heights[i - direction] - step);
    if (row >= 0 && row < heights.length) {
      height = Math.max(height, heights[row] - step);
      if (inRow(x - direction)) height = Math.max(height, heights[row - direction] - step * Math.SQRT2);
      if (inRow(x + direction)) height = Math.max(height, heights[row + direction] - step * Math.SQRT2);
    }
    heights[i] = height;
  }
}

/**
 * Mengubah tebing menjadi lereng: titik yang bersebelahan paling banyak berbeda `step`, dan puncaknya tetap.
 * Tanpa ini tepi foto tertarik menjadi garis-garis saat reliefnya diputar.
 */
export function limitSlope(heights, cols, step) {
  const result = Float32Array.from(heights);
  sweep(result, cols, step, 1);
  sweep(result, cols, step, -1);
  return result;
}
