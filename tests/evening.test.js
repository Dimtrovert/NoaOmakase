import { describe, expect, test } from 'vitest';
import { COURSES } from '../src/content/courses.js';
import {
  EVENING_END, cardLift, cardSlide, courseAt, courseFill, hasOwnSpot, listDishes, openingAmount, poseDish, startOf,
} from '../src/three/evening/poses.js';

const IN_PLACE = 2.6; // satuan konter dari titik fokus; lebih jauh dari ini hidangan sudah di luar layar ponsel

describe.each(['wide', 'tall'])('babak malam, tata letak %s', (layout) => {
  const dishes = listDishes(COURSES, layout);

  test('setiap hidangan punya tempat di meja akhir', () => {
    expect(dishes).toHaveLength(COURSES.flatMap((course) => course.dishes).length);
    dishes.forEach((dish) => expect(dish.finale).toMatchObject({ x: expect.any(Number), z: expect.any(Number), size: expect.any(Number) }));
  });

  test('hidangan belum terlihat sebelum babaknya', () => {
    const fourth = dishes.find((dish) => dish.course === 3);
    expect(poseDish(fourth, startOf(1)).opacity).toBe(0);
  });

  test('di tengah babaknya, hidangan berada di titik fokus', () => {
    dishes.forEach((dish) => {
      const pose = poseDish(dish, startOf(dish.course) + 0.75);
      expect(pose.opacity).toBe(1);
      expect(pose.x).toBeCloseTo(dish.focus.x, 3);
      expect(pose.z).toBeCloseTo(dish.focus.z, 3);
    });
  });

  test('setelah babaknya lewat, hidangan menyingkir', () => {
    expect(poseDish(dishes[0], startOf(1) + 0.6).opacity).toBe(0);
  });

  test('meja tidak pernah kosong: selalu ada foto pembuka atau hidangan', () => {
    const empty = [];
    for (let beat = 0; beat <= startOf(COURSES.length); beat += 0.02) {
      const served = dishes.map((dish) => {
        const { x, z, opacity } = poseDish(dish, beat);
        return Math.hypot(x - dish.focus.x, z - dish.focus.z) < IN_PLACE ? opacity : 0;
      });
      if (Math.max(openingAmount(beat), ...served) < 0.4) empty.push(beat.toFixed(2));
    }
    expect(empty).toEqual([]);
  });

  test('di akhir malam semua hidangan kembali terlihat di tempatnya', () => {
    dishes.forEach((dish) => {
      const pose = poseDish(dish, EVENING_END);
      expect(pose.opacity).toBe(1);
      expect(pose.x).toBeCloseTo(dish.finale.x, 3);
      expect(pose.scale).toBeCloseTo(dish.finale.size, 3);
    });
  });

  test('tanpa gerak, hidangan muncul langsung di tempatnya', () => {
    const pose = poseDish(dishes[0], startOf(0) + 0.1, { calm: true });
    expect(pose).toMatchObject({ x: dishes[0].focus.x, z: dishes[0].focus.z, opacity: 1 });
  });
});

describe('ketukan malam', () => {
  test('babak aktif mengikuti ketukan: pembuka, tujuh babak, lalu penutup', () => {
    expect(courseAt(0)).toBe(-1);
    expect(courseAt(startOf(0) + 0.1)).toBe(0);
    expect(courseAt(startOf(6) + 0.5)).toBe(6);
    expect(courseAt(EVENING_END)).toBe(COURSES.length);
  });

  test('isi garis kemajuan dibatasi 0 sampai 1', () => {
    expect(courseFill(2, startOf(2) + 0.5)).toBeCloseTo(0.5);
    expect(courseFill(2, 0)).toBe(0);
    expect(courseFill(2, EVENING_END)).toBe(1);
  });
});

describe('pembuka malam', () => {
  test('foto meja penuh selama judul, lalu habis setelah hidangan pertama datang', () => {
    expect(openingAmount(0)).toBe(1);
    expect(openingAmount(startOf(0) - 0.8)).toBe(1);
    expect(openingAmount(startOf(0) + 0.3)).toBe(0);
  });

  test('kartu menu ditarik dari serbet selagi fotonya masih penuh', () => {
    expect(cardSlide(startOf(0) - 0.8)).toBe(0);
    expect(cardSlide(startOf(0) - 0.5)).toBeGreaterThan(0.5);
    expect(openingAmount(startOf(0) - 0.5)).toBe(1);
  });

  test('kartu tiba di tempatnya sebelum hidangan pertama dilingkari', () => {
    expect(cardLift(startOf(0) - 0.5)).toBe(0);
    expect(cardLift(startOf(0) + 0.3)).toBe(1);
  });
});

describe('mengubah menu di courses.js', () => {
  test('setiap hidangan punya letak sendiri, bukan letak bawaan', () => {
    const names = COURSES.flatMap((course) => course.dishes.map((dish) => dish.relief));
    expect(names.filter((name) => !hasOwnSpot(name))).toEqual([]);
  });

  test('hidangan tanpa letak khusus tetap tampil di letak bawaan', () => {
    const [dish] = listDishes([{ dishes: [{ relief: 'hidangan-baru' }] }], 'wide');
    expect(dish.focus.size).toBeGreaterThan(0);
    expect(dish.finale.size).toBeGreaterThan(0);
  });

  test('lamanya malam mengikuti jumlah babak', () => {
    expect(startOf(COURSES.length)).toBeLessThan(EVENING_END);
    expect(startOf(COURSES.length) + 2).toBeGreaterThan(EVENING_END);
  });
});
