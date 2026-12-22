import { Object3D } from 'three';
import { expect, test } from 'vitest';
import { createShapedRoom } from '../src/three/house/shaped-room.js';

const PHOTOS = {
  wide: { room: { name: 'lebar' }, lift: 0, opening: { x: 10, y: 20 } },
  tall: { room: { name: 'tegak' }, lift: 0.1, opening: { x: 30, y: 40 } },
};
const loadRoom = async ({ name }) => ({ mesh: Object.assign(new Object3D(), { name }), uniforms: { name }, coverTangent: () => 1 });
const shownIn = (room) => room.mesh.children.map(({ name }) => name);

test('saat layar diputar, foto ruangan berganti beserta letak jalannya', async () => {
  const room = await createShapedRoom(loadRoom, PHOTOS, 1454 / 1286);
  expect(shownIn(room)).toEqual(['tegak']);
  expect(room).toMatchObject({ lift: 0.1, opening: { x: 30, y: 40 }, uniforms: { name: 'tegak' } });
  await room.fit(16 / 9);
  expect(shownIn(room)).toEqual(['lebar']);
  expect(room).toMatchObject({ lift: 0, opening: { x: 10, y: 20 }, uniforms: { name: 'lebar' } });
});
