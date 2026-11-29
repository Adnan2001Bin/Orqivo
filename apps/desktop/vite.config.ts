// Standalone renderer: `pnpm dev` serves the UI in a plain browser on http://localhost:5173,
// and Vitest runs every unit/component test under src/.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { rendererAlias, rendererPlugins, rendererRoot } from './vite.renderer';

export default defineConfig({
  root: rendererRoot,
  plugins: rendererPlugins(),
  resolve: { alias: rendererAlias },
  server: { port: 5173, strictPort: true },
  test: {
    // Vite's root is src/renderer; tests live in src/main too, so Vitest starts at the package.
    root: fileURLToPath(new URL('.', import.meta.url)),
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/renderer/src/test/setup.ts'],
  },
});
