import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, preview } from 'vite';

/** Satu build dan satu server untuk semua tes browser, di folder sementara supaya `dist` yang sedang dibuka orang tidak tersentuh. */
export default async function setup(project) {
  const outDir = await mkdtemp(join(tmpdir(), 'noa-e2e-'));
  await build({ logLevel: 'error', build: { outDir, emptyOutDir: true } });
  const server = await preview({ preview: { port: 0 }, build: { outDir }, logLevel: 'error' });
  project.provide('address', server.resolvedUrls.local[0]);
  return async () => {
    await server.close();
    await rm(outDir, { recursive: true, force: true });
  };
}
