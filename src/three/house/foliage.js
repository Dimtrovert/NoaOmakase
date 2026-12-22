const NEAREST = 65535;
const WALL_SHARE = 0.1; // sepersepuluh titik terjauh di tiap baris pasti dinding atau lantainya
const SAME_WALL = 0.035 * NEAREST; // selisih sekecil ini antarbaris masih dinding yang sama
const LEAF_GAP = 0.27 * NEAREST; // lebih dekat dari dindingnya sejauh ini: daun atau batang pohon
/** Daun diperlebar beberapa petak supaya tepinya tidak tertarik ke dinding. Angkanya kepekatan tiap petak tambahan. */
const RINGS = [255, 255, 255, 255, 150, 0];

function wallDepths({ cols, rows }, depths) {
  return Uint16Array.from({ length: rows }, (_, row) => {
    const sorted = depths.slice(row * cols, (row + 1) * cols).sort();
    return sorted[Math.floor((cols - 1) * WALL_SHARE)];
  });
}

/** Dinding berdiri tegak: dari baris atas sampai kakinya sama jauh, juga di baris yang hampir penuh daun. */
function straighten(rows) {
  const farthest = Math.min(...rows);
  const isWall = (value) => value - farthest < SAME_WALL;
  const top = rows.findIndex(isWall);
  const foot = rows.findLastIndex(isWall);
  const found = rows.filter(isWall).sort();
  const wall = found[Math.floor(found.length / 2)];
  return rows.map((value, row) => (row >= top && row <= foot ? wall : value));
}

/** Meneruskan daun satu petak ke luar. Petak baru memakai kedalaman tetangganya yang terdekat dengan kamera. */
function growOnce({ cols, rows }, leaves) {
  const grown = leaves.slice();
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (leaves[row * cols + col] > 0) continue;
      let nearest = 0;
      for (let y = Math.max(0, row - 1); y <= Math.min(rows - 1, row + 1); y++) {
        for (let x = Math.max(0, col - 1); x <= Math.min(cols - 1, col + 1); x++) nearest = Math.max(nearest, leaves[y * cols + x]);
      }
      grown[row * cols + col] = nearest;
    }
  }
  return grown;
}

/**
 * Memisahkan peta kedalaman fasad menjadi dua lapisan, supaya kamera bisa maju melewati pepohonan:
 * `wall` = dinding dan lantai tanpa daun, satu kedalaman untuk tiap baris foto;
 * `leaves` = kedalaman daun dan batang, `mask` = tempatnya pada foto (0–255).
 */
export function splitFoliage({ cols, rows }, depths) {
  const wall = straighten(wallDepths({ cols, rows }, depths));
  const isLeaf = (value, i) => value - wall[Math.floor(i / cols)] > LEAF_GAP;
  let leaves = depths.map((value, i) => (isLeaf(value, i) ? value : 0));
  let mask = Uint8Array.from(leaves, (value) => (value > 0 ? RINGS[0] : 0));
  RINGS.forEach((strength) => {
    const grown = growOnce({ cols, rows }, leaves);
    mask = mask.map((value, i) => (leaves[i] === 0 && grown[i] > 0 ? strength : value));
    leaves = grown;
  });
  return { wall, leaves, mask };
}
