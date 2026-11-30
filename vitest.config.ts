import { defineConfig } from 'vitest/config';

// Pruebas de todo el monorepo. Se ejecutan con: npm test
export default defineConfig({
  test: {
    include: ['packages/*/test/**/*.test.{ts,mjs}', 'apps/*/test/**/*.test.ts'],
    environment: 'node',
  },
});
