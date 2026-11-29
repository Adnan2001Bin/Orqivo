import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    // tokens.test.ts reads tokens.css as text (`?raw`); Vitest empties CSS unless it's included here.
    css: { include: [/tokens\.css/] },
  },
});
