import {
  BackSide, Color, DirectionalLight, HalfFloatType, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial,
  PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3, WebGLCubeRenderTarget, CubeCamera,
} from 'three';

/**
 * Tata cahaya meniru panel lampu washi yang menggantung di atas konter NOA.
 * KEY_PANEL dipakai bersama oleh skrip bake, jadi arah bayangan nasi selalu cocok dengan lampunya.
 */
export const KEY_PANEL = { center: [-3.4, 9.5, 4.6], width: 8, depth: 5.5 };

const WARM = new Color('#fff0df');
const PANELS = [
  // x, y, z, lebar, dalam, terang
  [-5.2, 9.2, 3.6, 1.7, 1.2, 62],
  [-2.0, 9.9, 4.6, 1.9, 1.2, 74],
  [2.3, 9.3, 3.8, 1.6, 1.2, 46],
  [-3.4, 10.4, -0.4, 1.7, 1.1, 40],
  [0.9, 9.7, -1.2, 1.6, 1.1, 34],
  [5.9, 10.2, 0.8, 1.6, 1.2, 30],
  [-2.2, 9.4, -5.4, 2.0, 1.2, 40],
  [3.4, 9.0, -6.2, 1.9, 1.2, 36],
];

function panelMesh([x, y, z, w, d, power]) {
  const material = new MeshBasicMaterial({ color: WARM.clone().multiplyScalar(power) });
  material.toneMapped = false;
  const mesh = new Mesh(new PlaneGeometry(w, d), material);
  mesh.position.set(x, y, z);
  mesh.rotation.x = Math.PI / 2;
  mesh.userData.power = power;
  return mesh;
}

function card(color, power, w, h, position, target) {
  const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) });
  material.toneMapped = false;
  const mesh = new Mesh(new PlaneGeometry(w, h), material);
  mesh.position.set(...position);
  mesh.lookAt(...target);
  return mesh;
}

/** Ruangan gelap berlapis kayu dengan panel lampu; hanya dipakai untuk pantulan. */
function createRoom() {
  const room = new Scene();
  room.add(new Mesh(new SphereGeometry(60, 32, 16), new ShaderMaterial({
    side: BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 vP;
      void main(){
        vec3 d = normalize(vP);
        vec3 c = mix(vec3(.010,.007,.005), vec3(.055,.034,.021), smoothstep(-.1,.75,d.y));
        // cakrawala yang hangat, paling terang di belakang makanan
        float horizon = exp(-pow((d.y - .16) / .34, 2.));
        c += vec3(.24,.18,.128) * horizon * mix(.4, 1., smoothstep(.35, -.75, d.z));
        gl_FragColor = vec4(c, 1.);
      }`,
  })));
  const panels = PANELS.map(panelMesh);
  room.add(...panels);
  room.add(card('#ffe2c0', 0.75, 20, 6, [3, 4.5, -16], [0, 1, 0])); // dinding terang di belakang
  room.add(card('#ffe3c4', 1.15, 14, 8, [-5, 7, 15], [0, 1, 0])); // pantulan lembut dari sisi tamu
  room.add(card('#ffe8d2', 0.6, 8, 7, [13, 4, 7], [0, 1, 0]));
  room.add(card('#ffdcb8', 0.5, 7, 7, [-14, 4, 3], [0, 1, 0]));
  return { room, panels };
}

export function createLightRig(renderer) {
  const { room } = createRoom();
  const cube = new WebGLCubeRenderTarget(256, {
    type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
  });
  const probe = new CubeCamera(0.1, 100, cube);
  probe.position.set(0, 1.5, 0);
  probe.update(renderer, room);

  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromCubemap(cube.texture).texture;
  pmrem.dispose();
  room.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });

  const key = new DirectionalLight('#ffe2c6', 2.6);
  key.position.set(...KEY_PANEL.center);
  const direction = new Vector3(...KEY_PANEL.center).normalize();
  return { environment, cube: cube.texture, key, direction };
}
