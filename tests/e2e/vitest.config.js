import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/e2e/*.e2e.js'],
    globalSetup: ['tests/e2e/server.js'],
    maxWorkers: 4,
    maxConcurrency: 3, // tiap tes punya halaman 3D sendiri; lebih banyak dari ini hanya saling menunggu kartu grafis
    testTimeout: 45_000,
    hookTimeout: 60_000,
  },
});
