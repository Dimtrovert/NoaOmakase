import { describe, expect, test } from 'vitest';
import { createShapeSwitch } from '../src/three/shared/shape-switch.js';

const WIDE = 16 / 9;
const TALL = 9 / 16;

/** Pemilih tiruan: mencatat bahan yang diminta dan yang terpasang; `hold` bisa menahan atau menggagalkan muatannya. */
function createSwitch({ hold = () => {} } = {}) {
  const asked = [];
  const shown = [];
  const load = async (shape) => {
    asked.push(shape);
    await hold(shape);
    return `bahan ${shape}`;
  };
  return { asked, shown, fit: createShapeSwitch({ wideFrom: 1.4, load, show: (item) => shown.push(item) }) };
}

describe('bahan mengikuti bentuk layar', () => {
  test('yang dimuat hanya yang cocok; jendela hampir persegi memakai bahan tegak', async () => {
    const { asked, shown, fit } = createSwitch();
    expect(await fit(1454 / 1286)).toBe(true);
    expect(await fit(TALL)).toBe(false); // bentuknya sama, tidak ada yang berganti
    expect([asked, shown]).toEqual([['tall'], ['bahan tall']]);
  });

  test('layar diputar bolak-balik: berganti setiap kali, diunduh sekali saja', async () => {
    const { asked, shown, fit } = createSwitch();
    await fit(TALL);
    await fit(WIDE);
    await fit(TALL);
    expect(asked).toEqual(['tall', 'wide']);
    expect(shown).toEqual(['bahan tall', 'bahan wide', 'bahan tall']);
  });

  test('diputar kembali selagi memuat: yang terpasang tetap yang cocok', async () => {
    let release;
    const { shown, fit } = createSwitch({ hold: (shape) => (shape === 'wide' ? new Promise((resolve) => { release = resolve; }) : undefined) });
    await fit(TALL);
    const turning = fit(WIDE);
    await fit(TALL);
    release();
    expect(await turning).toBe(false);
    expect(shown).toEqual(['bahan tall']);
  });

  test('muatan yang gagal dicoba lagi, dan bahan lama tetap terpasang', async () => {
    let refuse = true;
    const { shown, fit } = createSwitch({ hold: (shape) => { if (shape === 'wide' && refuse) throw new Error('jaringan putus'); } });
    await fit(TALL);
    await expect(fit(WIDE)).rejects.toThrow('jaringan putus');
    expect(shown).toEqual(['bahan tall']);
    refuse = false;
    expect(await fit(WIDE)).toBe(true);
  });
});
