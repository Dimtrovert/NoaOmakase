import { afterEach, describe, expect, test, vi } from 'vitest';
import { createChapters, locateChapter, progressOf } from '../src/lib/chapters.js';

const SCREEN = 800;
const chapter = { top: 2000, height: 4000 };

describe('letak bab di layar', () => {
  test('sebelum masuk layar, bidang gambar ikut di bawah', () => {
    const area = locateChapter(chapter, 1500, SCREEN);
    expect(area).toMatchObject({ view: 500, top: 500, bottom: 800 });
    expect(progressOf(area, chapter.height, SCREEN)).toBe(0);
  });

  test('selama menempel, bidang gambar diam dan kemajuan bertambah', () => {
    const area = locateChapter(chapter, 2000 + 1600, SCREEN);
    expect(area).toMatchObject({ view: 0, top: 0, bottom: 800 });
    expect(progressOf(area, chapter.height, SCREEN)).toBeCloseTo(0.5);
  });

  test('di ujung bab, bidang gambar ikut naik bersama halaman', () => {
    const area = locateChapter(chapter, 2000 + 3500, SCREEN);
    expect(area).toMatchObject({ view: -300, top: 0, bottom: 500 });
    expect(progressOf(area, chapter.height, SCREEN)).toBe(1);
  });

  test('bab setinggi layar tidak membagi dengan nol', () => {
    const area = locateChapter({ top: 0, height: SCREEN }, 0, SCREEN);
    expect(progressOf(area, SCREEN, SCREEN)).toBe(0);
  });
});

describe('cerita tiap bab', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('belum berjalan sebelum halaman diukur, lalu mengikuti gulir', () => {
    const screen = 100;
    vi.stubGlobal('window', { scrollY: 0 });
    const chapters = createChapters({ reducedMotion: true, screenHeight: () => screen });
    const near = vi.fn();
    const later = vi.fn();
    chapters.add({ section: { getBoundingClientRect: () => ({ top: 0, height: 300 }) }, onProgress: near });
    chapters.add({ section: { getBoundingClientRect: () => ({ top: 300, height: 300 }) }, onProgress: later });
    chapters.advance(0.016);
    expect(near).not.toHaveBeenCalled();
    chapters.measure();
    chapters.advance(0.016);
    expect(near).toHaveBeenCalledWith(0);
    expect(later).not.toHaveBeenCalled(); // masih di bawah layar
  });
});
