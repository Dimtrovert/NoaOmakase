const SPARE = 1.04; // foto sedikit melebihi bukaannya, ruang untuk gerak kecil kamera

/**
 * Pintu rumah lebih tinggi daripada foto lobinya, jadi dari halaman kamera akan melihat melewati tepi foto itu.
 * Karena itu lobi mendekat bersama kamera: besarnya selalu pas dengan bukaan pintu, lalu diam begitu memenuhi layar.
 * Hasilnya jarak kamera di belakang titik pemotretan lobi, dalam meter.
 *
 * `ahead` = jarak kamera ke pintu; `nearest` = jarak titik terdekat pada foto.
 * `opening` = setengah ukuran pintu dalam meter; `view` dan `photo` = setengah bukaan layar dan foto (tangen).
 */
export function portalDistance({ ahead, opening, view, photo, nearest }) {
  const seen = (axis) => (ahead > 0 ? Math.min(opening[axis] / ahead, view[axis]) : view[axis]);
  const covered = SPARE * Math.max(seen('tall') / photo.tall, seen('wide') / photo.wide);
  return nearest * Math.max(0, 1 / covered - 1);
}
