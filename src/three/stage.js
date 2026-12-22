import { ACESFilmicToneMapping, WebGLRenderer } from 'three';
import { damp } from '../lib/math.js';
import { createResolution } from './resolution.js';
import { createSceneLoader } from './scene-loader.js';
import { createTravel, isWanted } from './travel.js';

const POINTER_LAMBDA = 3.5;
const MAX_STEP = 0.1; // detik; mencegah lompatan setelah tab lama tidak aktif

function createRenderer(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.autoClear = false;
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // pemeriksaan ini menahan utas utama
  return renderer;
}

/** Posisi kursor −1 sampai 1, dihaluskan. Sentuhan jari diabaikan. */
function createPointer() {
  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  function follow(event) {
    if (event.pointerType === 'touch') return;
    target.x = (event.clientX / window.innerWidth) * 2 - 1;
    target.y = (event.clientY / window.innerHeight) * 2 - 1;
  }
  function settle(dt) {
    pointer.x = damp(pointer.x, target.x, POINTER_LAMBDA, dt);
    pointer.y = damp(pointer.y, target.y, POINTER_LAMBDA, dt);
  }
  return { pointer, follow, settle };
}

/**
 * Satu kanvas untuk semua bab 3D. Kanvas diam di belakang halaman, tiap bab digambar
 * tepat di area section-nya, jadi dua bab bisa bergantian tanpa kedipan.
 */
export function createStage({ canvas, quality, reducedMotion }) {
  const renderer = createRenderer(canvas);
  const resolution = createResolution(quality);
  const { pointer, follow, settle } = createPointer();
  const travel = createTravel();
  const size = { width: 1, height: 1, aspect: 1 };
  const entries = [];
  const loader = createSceneLoader({ renderer, context: { renderer, quality, reducedMotion }, size, pointer });
  let lost = false;

  function resize() {
    size.width = canvas.clientWidth;
    size.height = canvas.clientHeight;
    size.aspect = size.width / size.height;
    renderer.setPixelRatio(resolution.ratio);
    renderer.setSize(size.width, size.height, false);
    entries.forEach((entry) => entry.actor?.resize(size));
  }

  /** Memasangkan adegan 3D ke sebuah bab. `create` dipanggil saat bab hampir terlihat. */
  function attach(chapter, create) {
    const entry = { chapter, create, actor: null, loading: null, failures: 0 };
    entries.push(entry);
    return { load: () => loader.load(entry) };
  }

  function draw({ actor, chapter }) {
    const { view, top, bottom } = chapter.area;
    renderer.setScissorTest(true);
    renderer.setViewport(0, -view, size.width, size.height);
    renderer.setScissor(0, size.height - bottom, size.width, bottom - top);
    renderer.clear();
    renderer.render(actor.scene, actor.camera);
  }

  function frame(time, elapsed) {
    if (lost) return;
    const dt = Math.min(MAX_STEP, elapsed);
    settle(dt);
    const speed = travel(window.scrollY / size.height, elapsed);
    entries.filter((entry) => isWanted(entry.chapter.area, size.height, speed)).forEach((entry) => loader.load(entry));
    const shown = entries.filter((entry) => entry.actor && entry.chapter.visible);
    canvas.style.visibility = shown.length ? 'visible' : 'hidden'; // kalau tidak, gambar terakhir tetap tertinggal di kanvas
    shown.forEach((entry) => {
      entry.actor.update({ progress: entry.chapter.shown, time, dt, pointer });
      draw(entry);
    });
    if (shown.length && resolution.watch(elapsed)) renderer.setPixelRatio(resolution.ratio);
  }

  if (!reducedMotion) window.addEventListener('pointermove', follow, { passive: true });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault(); // tanda bahwa halaman siap menerima GPU kembali
    lost = true;
    loader.forget(entries);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    resize();
  });

  return { attach, resize, frame };
}
