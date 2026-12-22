import { describe, expect, test } from 'vitest';
import { HERO_OUT, STEP_STARTS, stepAt } from '../src/three/nigiri/script.js';

const LONGEST_GAP = 0.15; // ketukan; lebih lama dari ini bagian bawah layar ponsel terasa kosong

describe('teks langkah membuat nigiri', () => {
  test('langkah pertama menyusul begitu teks pembuka pergi', () => {
    expect(stepAt(HERO_OUT)).toBe(-1);
    expect(stepAt(HERO_OUT + LONGEST_GAP)).toBe(0);
  });

  test('sesudahnya teks berganti bersama gerak 3D tiap langkah', () => {
    expect(STEP_STARTS.map(stepAt)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});
