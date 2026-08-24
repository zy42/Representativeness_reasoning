import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: {
    sourcemap: true,
  },
  test: {
    coverage: {
      reporter: ['text', 'html'],
    },
  },
});
