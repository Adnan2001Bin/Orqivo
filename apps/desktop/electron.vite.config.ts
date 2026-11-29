// Electron build: main + preload (CommonJS, because a sandboxed preload can't be ESM) + renderer.
import { defineConfig } from 'electron-vite';
import { rendererAlias, rendererPlugins } from './vite.renderer';

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    resolve: { alias: rendererAlias },
    plugins: rendererPlugins(),
  },
});
