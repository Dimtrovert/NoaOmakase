import { beforeEach, describe, expect, test, vi } from 'vitest';
import { inTurn } from '../src/lib/idle.js';

describe('pekerjaan berat bergiliran', () => {
  let frame;
  beforeEach(() => {
    frame = 0;
    vi.stubGlobal('requestAnimationFrame', (callback) => setTimeout(() => { frame += 1; callback(); }, 0));
  });

  test('satu pekerjaan per frame, sesuai urutan', async () => {
    const seen = [];
    await Promise.all(['a', 'b', 'c'].map((name) => inTurn(() => seen.push([name, frame]))));
    expect(seen.map(([name]) => name)).toEqual(['a', 'b', 'c']);
    expect(new Set(seen.map(([, at]) => at)).size).toBe(3);
  });

  test('mengembalikan hasil pekerjaannya', async () => {
    expect(await inTurn(() => 42)).toBe(42);
  });

  test('satu kegagalan tidak menghentikan giliran berikutnya', async () => {
    const broken = inTurn(() => { throw new Error('rusak'); });
    const next = inTurn(() => 'jalan');
    await expect(broken).rejects.toThrow('rusak');
    expect(await next).toBe('jalan');
  });
});
