import { MathUtils, Vector3 } from 'three';
import { isWide } from '../../lib/layout.js';
import { lerp, smoothstep } from '../../lib/math.js';

export const CAMERA_Z = 10;
export const FOV = 28;
export const RELIEF_DEPTH = 0.4;
const VIEW_HEIGHT = 2 * CAMERA_Z * Math.tan(MathUtils.degToRad(FOV / 2));

/** Titik foto (dari kiri-atas, 0–1) → titik 3D di permukaan relief. */
export function surfacePoint({ cols, rows, width, height, depths }, [u, down]) {
  const depth = depths[Math.round(down * (rows - 1)) * cols + Math.round(u * (cols - 1))] / 65535;
  return new Vector3(u - 0.5, (0.5 - down) * (height / width), (depth - 0.5) * RELIEF_DEPTH);
}

/** Tinggi foto tuna sebagai bagian dari tinggi layar. */
export const fishShare = (scale, { width, height }) => (scale * height) / width / VIEW_HEIGHT;

/** 0 = potongan masih di samping teks, 1 = sudah di tengah layar. */
export const settleOf = (beat) => smoothstep(0.55, 1.45, beat);

/** Menata potongan tuna pada satu ketukan: dari samping teks, ke tengah, lalu didekati sampai seratnya memenuhi layar. */
export function placeTuna({ group, surface, shadow, uniforms, shadowUniforms }, zoomTo, { aspect, beat, time, pointer, calm }) {
  const wide = isWide(aspect);
  const span = VIEW_HEIGHT * aspect;
  const settle = settleOf(beat);
  const zoom = smoothstep(2.35, 3.25, beat) ** 1.6;
  const small = wide ? Math.min(span * 0.52, VIEW_HEIGHT * 1.05) : span * 0.9;
  const large = wide ? Math.min(span * 0.62, VIEW_HEIGHT * 1.14) : span * 0.88;
  const scale = lerp(small, large, settle) * (1 + zoom * 5.5);
  const x = lerp(wide ? span * 0.2 : 0, 0, settle);
  const y = lerp(wide ? -VIEW_HEIGHT * 0.03 : VIEW_HEIGHT * 0.16, wide ? VIEW_HEIGHT * 0.012 : 0, settle);
  group.scale.setScalar(scale);
  // saat mendekat, titik incar ditarik ke tengah layar
  group.position.set(x - zoomTo.x * scale * zoom, y - zoomTo.y * scale * zoom + Math.sin(time * 0.7) * 0.03 * calm, 0);
  surface.rotation.set(
    pointer.y * 0.1 * calm,
    lerp(-0.42, 0.06, settle) + (pointer.x * 0.16 + Math.sin(time * 0.4) * 0.06) * calm * (1 - zoom),
    lerp(-0.07, 0, settle),
  );
  shadow.position.set(0.01, -0.07, -0.3);
  shadowUniforms.uOpacity.value = 0.42 * (1 - zoom);
  uniforms.uLight.value.set(-0.4 + pointer.x * 0.7 + Math.sin(time * 0.45) * 0.3 * calm, 0.75, 0.55);
}
