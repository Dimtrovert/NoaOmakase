import { BufferAttribute, Vector3, Vector4 } from 'three';
import { NEAREST, clampIndex } from './photo-depth.js';

const AROUND = 3; // petak; sejauh ini tiap titik mencari latar di belakang tepi benda

/** Nilai terkecil dalam jangkauan AROUND petak, menyusuri kisi selebar `step` per langkah. */
function lowest(values, step, limitsOf) {
  const found = values.slice();
  for (let i = 0; i < values.length; i++) {
    const [first, last] = limitsOf(i);
    const until = Math.min(last, i + AROUND * step);
    for (let j = Math.max(first, i - AROUND * step); j <= until; j += step) if (values[j] < found[i]) found[i] = values[j];
  }
  return found;
}

/** Mencatat kedalaman terjauh di sekitar tiap titik lembaran. Hanya di dekat tepi benda nilainya berbeda dari titik itu sendiri. */
export function attachGround(geometry, { cols, rows }, depths) {
  const alongRow = (i) => { const start = i - (i % cols); return [start, start + cols - 1]; };
  const alongColumn = (i) => [i % cols, (rows - 1) * cols + (i % cols)];
  const farthest = lowest(lowest(depths, 1, alongRow), cols, alongColumn);
  const across = cols + 2; // satu titik bingkai di tiap sisi, lihat createPhotoGeometry
  const ground = new Float32Array(across * (rows + 2));
  for (let i = 0; i < ground.length; i++) {
    const inPhoto = clampIndex(Math.floor(i / across) - 1, rows) * cols + clampIndex((i % across) - 1, cols);
    ground[i] = farthest[inPhoto] / NEAREST;
  }
  geometry.setAttribute('ground', new BufferAttribute(ground, 1));
  return geometry;
}

/** Bahan pencarian permukaan: `map` = peta kedalaman rapat, sisanya lensa foto (lihat measurePhoto). */
export function createSurface({ map, tall, wide, near, far }) {
  const eye = new Vector3();
  return {
    uniforms: { uNearMap: { value: map }, uEye: { value: eye }, uLens: { value: new Vector4(wide, tall, 1 / far, 1 / near - 1 / far) } },
    /** Letak kamera dilihat dari titik pemotretan foto; dipanggil sebelum lembarannya digambar. */
    lookFrom(camera, mesh) {
      mesh.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld));
    },
  };
}

/**
 * `seenSurface()` = tempat pada foto yang benar-benar terlihat di piksel ini.
 *
 * Lembaran fotonya kasar dan sengaja sedikit lebih besar dari bendanya. Di dekat tepi benda, garis pandang diteruskan
 * ke belakang sampai mengenai kedalaman pada peta yang jauh lebih rapat, jadi tepinya mengikuti foto, bukan petak kisi.
 * Bagian di balik benda tidak pernah terfoto: di sana latar tepat di luar tepi bendanya dicerminkan.
 */
export const PHOTO_SURFACE = /* glsl */ `
  struct Surface { vec2 uv, dx, dy; float near, hidden; }; // hidden = seberapa jauh di balik benda, bagian lebar foto

  #ifndef SURFACE
    Surface seenSurface(){ return Surface(vUv, dFdx(vUv), dFdy(vUv), vNear, 0.); }
  #else
  uniform sampler2D uNearMap; uniform vec4 uLens; uniform vec3 uEye;
  varying float vGround;             // kedalaman terjauh di sekitar titik ini
  const int MARCH = 12, HALVINGS = 5;
  const float SAME = .035;           // selisih sekecil ini masih permukaan yang sama
  const float CLIFF = .05;           // lompatan sebesar ini dalam dua titik peta: tepi benda
  const float RIM = 3.;              // titik peta; selebar ini tepi benda masih tercampur warna latarnya
  const float HAZE = .3;             // makin jauh di balik benda, latar yang dicerminkan makin buram

  float nearAt(vec2 uv){ return textureLod(uNearMap, uv, 0.).r; }
  float depthOf(float near){ return 1. / (uLens.z + near * uLens.w); }
  // tempat pada foto yang dilewati garis pandang di kedalaman near
  vec2 passing(vec2 slope, float near){
    float z = depthOf(near);
    return (uEye.xy - slope * (z + uEye.z)) / (uLens.xy * z) * .5 + .5;
  }
  // spread = perubahan arah pandang ke piksel sebelah
  Surface surfaceAt(vec2 uv, mat2 spread, float near, float blur, float hidden){
    float z = depthOf(near);
    vec2 scale = -.5 * blur * (z + uEye.z) / (uLens.xy * z);
    return Surface(uv, spread[0] * scale, spread[1] * scale, near, hidden);
  }

  Surface seenSurface(){
    vec3 ray = vLocal - uEye;
    vec2 slope = ray.xy / ray.z;
    mat2 spread = mat2(dFdx(slope), dFdy(slope)); // hanya berlaku bila dihitung sebelum percabangan
    // lembarannya sendiri lebih halus daripada petanya; peta hanya menentukan apakah titik ini masih bendanya
    if (vNear - vGround < SAME || nearAt(vUv) > vNear - SAME) return surfaceAt(vUv, spread, vNear, 1., 0.);
    float high = vNear, low = vGround;
    vec2 size = vec2(textureSize(uNearMap, 0));
    vec2 travel = (passing(slope, low) - passing(slope, high)) * size;
    float reach = max(length(travel), 1e-4);

    // maju sampai garis pandang berada di balik permukaan foto; mula-mula pendek karena permukaannya biasanya sudah dekat
    float open = high, shut = low;
    bool crossed = false;
    for (int i = 1; i <= MARCH; i++) {
      float far = float(i) / float(MARCH), n = mix(high, low, far * far);
      if (nearAt(passing(slope, n)) >= n) { shut = n; crossed = true; break; }
      open = n;
    }
    if (!crossed) { // permukaannya lebih jauh lagi
      float beyond = nearAt(passing(slope, low));
      return surfaceAt(passing(slope, beyond), spread, beyond, 1., 0.);
    }
    for (int i = 0; i < HALVINGS; i++) {
      float n = (open + shut) * .5;
      if (nearAt(passing(slope, n)) >= n) shut = n; else open = n;
    }

    vec2 way = travel / reach / size;  // satu titik peta, searah garis pandang masuk ke balik benda
    vec2 at = passing(slope, open);
    float rim = RIM * smoothstep(0., 4., reach);
    if (nearAt(at + way) - nearAt(at - way) < CLIFF) {
      // permukaan biasa; yang menempel di tepi benda digeser sedikit karena warnanya tercampur
      bool beside = nearAt(at + way * rim) - open > CLIFF;
      return surfaceAt(beside ? at - way * rim : at, spread, open, 1., 0.);
    }
    vec2 outside = at - way * rim;
    float ground = nearAt(outside);
    float hidden = max(0., dot((passing(slope, ground) - at) * size, travel / reach));
    float away = hidden;
    for (int i = 0; i < 4; i++) if (abs(nearAt(outside - way * away) - ground) > CLIFF) away *= i < 3 ? .5 : 0.; // jangan sampai mengenai benda lain
    return surfaceAt(outside - way * away, spread, ground, 1. + hidden * HAZE, hidden / size.x);
  }
  #endif`;
