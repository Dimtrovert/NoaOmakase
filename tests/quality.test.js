import { afterEach, describe, expect, test, vi } from 'vitest';
import { canDraw3D } from '../src/lib/quality.js';

const RENDERER = 1;
const UNMASKED = 2;

/** Browser tiruan yang kartu grafisnya bernama `renderer`; `real` nama aslinya bila disembunyikan. */
function pretend(renderer, real) {
  const gl = {
    RENDERER,
    getParameter: (key) => (key === RENDERER ? renderer : real),
    getExtension: () => (real ? { UNMASKED_RENDERER_WEBGL: UNMASKED } : null),
  };
  const getContext = vi.fn(() => gl);
  vi.stubGlobal('document', { createElement: () => ({ getContext }) });
  return getContext;
}

afterEach(() => vi.unstubAllGlobals());

describe('canDraw3D', () => {
  test.each([
    ['Google PageSpeed', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)'],
    ['Windows tanpa kartu grafis', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)'],
    ['Linux tanpa kartu grafis', 'llvmpipe (LLVM 15.0.7, 256 bits)'],
  ])('%s: tidak, juga bila namanya disembunyikan', (_, name) => {
    pretend(name);
    expect(canDraw3D()).toBe(false);
    pretend('WebKit WebGL', name);
    expect(canDraw3D()).toBe(false);
  });

  test.each([
    ['iPhone', 'WebKit WebGL', 'Apple GPU'],
    ['Android', 'WebKit WebGL', 'Adreno (TM) 610'],
    ['Firefox', 'ANGLE (NVIDIA, NVIDIA GeForce GTX 980 Direct3D11 vs_5_0 ps_5_0), or similar', undefined],
    ['nama yang tidak bisa dibaca', 'WebKit WebGL', undefined],
  ])('%s: ya', (_, name, real) => {
    pretend(name, real);
    expect(canDraw3D()).toBe(true);
  });

  test('browser yang mengaku lambat tidak dipaksa menggambar 3D', () => {
    const getContext = pretend('Mali-G52');
    getContext.mockReturnValue(null);
    expect(canDraw3D()).toBe(false);
    expect(getContext).toHaveBeenCalledWith('webgl2', { failIfMajorPerformanceCaveat: true });
  });
});
