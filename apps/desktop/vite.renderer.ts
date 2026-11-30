// Renderer build settings shared by vite.config.ts (browser + Vitest) and electron.vite.config.ts,
// so the browser prototype and the Electron window can't drift apart.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import type { PluginOption } from 'vite';

export const rendererRoot = fileURLToPath(new URL('./src/renderer', import.meta.url));
const rendererSrc = join(rendererRoot, 'src');

/** `@/…` resolves to src/renderer/src (also declared in tsconfig.web.json and components.json). */
export const rendererAlias = { '@': rendererSrc };

const appVersion = (
  JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
    version: string;
  }
).version;

export function rendererPlugins(): PluginOption[] {
  return [
    // `__APP_VERSION__` (status bar, Settings): the desktop package version.
    {
      name: 'orqivo-app-version',
      config: () => ({ define: { __APP_VERSION__: JSON.stringify(appVersion) } }),
    },
    // TanStack Router must come before the React plugin.
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      routesDirectory: join(rendererSrc, 'routes'),
      generatedRouteTree: join(rendererSrc, 'routeTree.gen.ts'),
    }),
    react(),
    tailwindcss(),
  ];
}
