import { DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector4 } from 'three';
import { loadPhoto } from '../shared/photo-texture.js';

/** Letak pintu pada foto fasad 1916×1080, dan bidang di sekitarnya yang punya versi lebih tajam. */
const DOOR = { left: 871, right: 1057.8, top: 434, bottom: 727 };
const DETAIL = { left: 760, top: 389.75, width: 420, height: 370 };
const OPEN_ANGLE = 1.42;

const uvRect = ({ left, right, top, bottom }, { width, height }) => new Vector4(left / width, 1 - bottom / height, right / width, 1 - top / height);

function createLeaf(map, uniforms, { width, height, side }) {
  const geometry = new PlaneGeometry(width, height);
  geometry.translate((-side * width) / 2, 0, 0); // engsel di tepi luar
  const mesh = new Mesh(geometry, new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    uniforms: { uMap: { value: map }, uTint: uniforms.uTint, uContrast: uniforms.uContrast, uTurn: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform vec3 uTint; uniform float uContrast, uTurn; varying vec2 vUv;
      void main(){
        vec3 c = pow(texture2D(uMap, vUv).rgb, vec3(uContrast)) * uTint;
        // sisi daun pintu yang berputar menangkap cahaya hangat dari dalam
        c = mix(c, c * vec3(.62, .46, .32), smoothstep(0., 1., uTurn));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  return mesh;
}

/** Melubangi fasad tepat di pintunya, lalu memasang dua daun pintu asli yang bisa dibuka. */
export async function createDoors({ facade, base, renderer }) {
  const [left, right, detail] = await Promise.all(
    ['door-left', 'door-right', 'door-detail'].map((name) => loadPhoto(`${base}img/house/${name}.webp`, renderer)),
  );
  const { entry, uniforms, pixelAt, pointAt } = facade;
  uniforms.uHole.value.copy(uvRect(DOOR, entry));
  uniforms.uDetail.value = detail;
  uniforms.uDetailRect.value.copy(uvRect({
    left: DETAIL.left, right: DETAIL.left + DETAIL.width, top: DETAIL.top, bottom: DETAIL.top + DETAIL.height,
  }, entry));

  const middleX = (DOOR.left + DOOR.right) / 2;
  const middleY = (DOOR.top + DOOR.bottom) / 2;
  const center = pointAt(middleX, middleY);
  const pixel = pixelAt(-center.z);
  const width = ((DOOR.right - DOOR.left) / 2) * pixel;
  const height = (DOOR.bottom - DOOR.top) * pixel;
  const group = new Group();
  const leaves = [[left, -1], [right, 1]].map(([map, side]) => {
    const leaf = createLeaf(map, uniforms, { width, height, side });
    leaf.position.set(center.x + side * width, center.y, center.z);
    leaf.renderOrder = facade.order + 1;
    group.add(leaf);
    return { leaf, side };
  });

  function setOpen(amount) {
    leaves.forEach(({ leaf, side }) => {
      leaf.rotation.y = side * amount * OPEN_ANGLE;
      leaf.material.uniforms.uTurn.value = amount;
    });
  }
  return { group, center, opening: { wide: width, tall: height / 2 }, setOpen };
}
