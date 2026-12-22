import { Object3D } from 'three';
import { describe, expect, test } from 'vitest';
import { createCounter } from '../src/three/house/counter.js';

const WIDE = 16 / 9;
const TALL = 9 / 16;

/** Pemuat tiruan: mencatat foto yang diminta, dan bisa ditahan atau digagalkan. */
function createLoader({ hold = () => {} } = {}) {
  const asked = [];
  const loadRoom = async ({ name }) => {
    asked.push(name);
    await hold(name);
    return { mesh: Object.assign(new Object3D(), { name }), uniforms: { name }, coverTangent: () => 1 };
  };
  return { asked, loadRoom };
}
const shownIn = (counter) => counter.mesh.children.map(({ name }) => name);

describe('foto konter mengikuti bentuk layar', () => {
  test('ponsel memakai foto tegak yang diangkat, layar lebar foto yang melebar', async () => {
    const { asked, loadRoom } = createLoader();
    const phone = await createCounter(loadRoom, TALL);
    const desktop = await createCounter(loadRoom, WIDE);
    expect(asked).toEqual(['counter-tall', 'counter']);
    expect(phone.lift).toBeGreaterThan(0);
    expect(desktop.lift).toBe(0);
  });

  test('saat ponsel diputar fotonya berganti, dan tidak diunduh dua kali', async () => {
    const { asked, loadRoom } = createLoader();
    const counter = await createCounter(loadRoom, TALL);
    await counter.fit(WIDE);
    expect(shownIn(counter)).toEqual(['counter']);
    expect(counter.uniforms.name).toBe('counter');
    await counter.fit(TALL);
    expect(shownIn(counter)).toEqual(['counter-tall']);
    expect(asked).toEqual(['counter-tall', 'counter']);
  });

  test('diputar bolak-balik selagi memuat: yang tampil tetap yang cocok', async () => {
    let release;
    const { loadRoom } = createLoader({ hold: (name) => (name === 'counter' ? new Promise((resolve) => { release = resolve; }) : undefined) });
    const counter = await createCounter(loadRoom, TALL);
    const turning = counter.fit(WIDE);
    await counter.fit(TALL);
    release();
    await turning;
    expect(shownIn(counter)).toEqual(['counter-tall']);
  });

  test('bila foto kedua gagal, foto pertama tetap tampil dan bisa dicoba lagi', async () => {
    let refuse = true;
    const { loadRoom } = createLoader({ hold: (name) => { if (name === 'counter' && refuse) throw new Error('jaringan putus'); } });
    const counter = await createCounter(loadRoom, TALL);
    await expect(counter.fit(WIDE)).rejects.toThrow('jaringan putus');
    expect(shownIn(counter)).toEqual(['counter-tall']);
    refuse = false;
    await counter.fit(WIDE);
    expect(shownIn(counter)).toEqual(['counter']);
  });
});
