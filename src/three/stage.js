import { ACESFilmicToneMapping, WebGLRenderer } from 'three';
import { damp } from '../lib/math.js';
import { showPhoto, showScene } from '../lib/picture.js';
import { createOverscan } from './overscan.js';
import { createResolution } from './resolution.js';
import { createSceneLoader } from './scene-loader.js';
import { createTravel, isWanted } from './travel.js';

const POINTER_LAMBDA = 3.5;
const MAX_STEP = 0.1; // detik; mencegah lompatan setelah tab lama tidak aktif
const TAKES_OVER = ['wheel', 'touchmove', 'keydown', 'pointerdown']; // pengunjung menggulir sendiri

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

/** Menggambar satu bab tepat di area section-nya; `screen` = tinggi kanvas. */
function drawChapter({ renderer, overscan, width, screen }, { actor, chapter }) {
  const { view, top, bottom } = chapter.area;
  renderer.setScissorTest(true);
  renderer.setViewport(0, -view, width, screen);
  renderer.setScissor(0, screen - bottom, width, bottom - top);
  renderer.clear();
  overscan.render(renderer, actor.scene, actor.camera);
  if (actor.overlay?.scene.visible) overscan.render(renderer, actor.overlay.scene, actor.overlay.camera);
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
  const overscan = createOverscan();
  /** Layar yang selalu terlihat; `share` = bagiannya dari tinggi kanvas, yang bisa sedikit lebih tinggi. */
  const size = { width: 1, height: 1, aspect: 1, share: 1 };
  let screen = 1;
  const entries = [];
  const loader = createSceneLoader({ renderer, context: { renderer, quality, reducedMotion, size }, size, pointer });
  let heading = null; // bab tujuan tautan yang baru diklik, sampai adegannya siap atau pengunjung menggulir sendiri
  let lost = false;

  function resize() {
    screen = canvas.clientHeight;
    size.width = canvas.clientWidth;
    size.height = parseFloat(getComputedStyle(canvas).minHeight) || screen; // 100svh, lihat .stage di base.css
    size.aspect = size.width / size.height;
    size.share = size.height / screen;
    overscan.setShare(size.share);
    renderer.setPixelRatio(resolution.ratio);
    renderer.setSize(size.width, screen, false);
    entries.forEach((entry) => entry.actor?.resize(size));
  }

  /** Memasangkan adegan 3D ke sebuah bab. `create` dipanggil saat bab hampir terlihat. */
  function attach(chapter, create) {
    const entry = { chapter, create, actor: null, drawn: false, loading: null, failures: 0 };
    entries.push(entry);
    return { load: () => loader.load(entry) };
  }

  /** Bab tujuan sebuah tautan dimuat sejak diklik, selagi halaman masih menggulir ke sana. */
  function expect(target) {
    heading = entries.find(({ chapter }) => chapter.section.contains(target) || target.contains(chapter.section)) ?? null;
  }

  /** Bab yang perlu dimuat sekarang. Selama ada bab tujuan, yang lain menunggu. */
  function pickWanted(elapsed) {
    const speed = travel(window.scrollY / screen, elapsed);
    if (heading?.actor || heading?.failures) heading = null;
    return heading ? [heading] : entries.filter((entry) => isWanted(entry.chapter.area, screen, speed));
  }

  /**
   * Foto bab yang sedang terlihat baru memudar setelah gambar pertama adegannya ada di kanvas, supaya layar tidak sempat
   * kosong. Bab yang belum terlihat langsung ditandai siap; gambarnya dibuat di frame yang sama saat ia masuk layar.
   */
  function replacePhotos() {
    entries.filter((entry) => entry.actor && !entry.drawn).forEach((entry) => {
      entry.drawn = true;
      showScene(entry.chapter.section);
    });
  }

  function frame(time, elapsed) {
    if (lost) return;
    const dt = Math.min(MAX_STEP, elapsed);
    settle(dt);
    const wanted = pickWanted(elapsed);
    wanted.forEach((entry) => loader.load(entry));
    wanted.filter((entry) => !entry.actor && entry.chapter.visible).forEach((entry) => showPhoto(entry.chapter.section)); // sampai adegannya siap
    const shown = entries.filter((entry) => entry.actor && entry.chapter.visible);
    canvas.style.visibility = shown.length ? 'visible' : 'hidden'; // kalau tidak, gambar terakhir tetap tertinggal di kanvas
    if (shown.length && resolution.watch(elapsed)) renderer.setPixelRatio(resolution.ratio); // sebelum menggambar, karena ini mengosongkan kanvas
    shown.forEach((entry) => {
      entry.actor.update({ progress: entry.chapter.shown, time, dt, pointer });
      drawChapter({ renderer, overscan, width: size.width, screen }, entry);
    });
    replacePhotos();
  }

  if (!reducedMotion) window.addEventListener('pointermove', follow, { passive: true });
  TAKES_OVER.forEach((type) => window.addEventListener(type, () => { heading = null; }, { passive: true }));
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault(); // tanda bahwa halaman siap menerima GPU kembali
    lost = true;
    loader.forget(entries);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    resize();
  });

  return { attach, expect, resize, frame };
}
