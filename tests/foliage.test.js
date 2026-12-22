import { describe, expect, test } from 'vitest';
import { splitFoliage } from '../src/three/house/foliage.js';

const WALL = 1000;
const FLOOR = 40000;
const LEAF = 30000;
const COLS = 30;
/** Baris 0–4 dinding dengan segerombol daun di kolom 20–24, baris 5–7 lantai yang memang dekat. */
const grid = { cols: COLS, rows: 8 };
const isLeaf = (row, col) => row < 5 && col >= 20 && col < 25;
const depths = Uint16Array.from({ length: COLS * 8 }, (_, i) => {
  const row = Math.floor(i / COLS);
  if (isLeaf(row, i % COLS)) return LEAF;
  return row < 5 ? WALL : FLOOR;
});
const { wall, leaves, mask } = splitFoliage(grid, depths);
const at = (cells, row, col) => cells[row * COLS + col];

describe('memisahkan daun dari dinding rumah', () => {
  test('dinding dan lantai menjadi satu bidang tanpa daun', () => {
    expect([...wall]).toEqual([WALL, WALL, WALL, WALL, WALL, FLOOR, FLOOR, FLOOR]); // satu kedalaman untuk tiap baris
  });

  test('baris yang hampir penuh daun tetap rata dengan dinding di atas dan di bawahnya', () => {
    const crowded = depths.map((value, i) => (Math.floor(i / COLS) === 2 && i % COLS > 0 ? LEAF : value));
    expect([...splitFoliage(grid, crowded).wall]).toEqual([...wall]);
  });

  test('daun ada di lapisannya sendiri, lantai yang dekat bukan daun', () => {
    expect(at(mask, 2, 22)).toBe(255);
    expect(at(mask, 2, 5)).toBe(0);
    expect(at(mask, 7, 5)).toBe(0);
    expect(at(leaves, 2, 22)).toBe(LEAF);
  });

  test('tepi daun diteruskan ke luar, jadi tidak tertarik ke dinding di belakangnya', () => {
    expect(at(leaves, 2, 18)).toBe(LEAF);
    expect(at(leaves, 2, 26)).toBe(LEAF);
    expect(at(mask, 2, 19)).toBe(255);
    expect(at(mask, 2, 10)).toBe(0);
  });
});
