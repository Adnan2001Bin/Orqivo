// Repo guardrails for apps/desktop (chunk C01). Run with: node --test "scripts/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = 'apps/desktop';
const has = (p) => existsSync(join(root, p));
const read = (p) => readFileSync(join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;

function sourceFiles(dir) {
  const abs = join(root, dir);
  if (!existsSync(abs)) return [];
  const out = [];
  for (const name of readdirSync(abs)) {
    const rel = `${dir}/${name}`;
    if (statSync(join(root, rel)).isDirectory()) out.push(...sourceFiles(rel));
    else if (/\.(ts|tsx|js|mjs|cjs)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(rel);
  }
  return out;
}

test('apps/desktop package has the scripts and the confirmed stack, pinned', () => {
  const pkg = json(`${app}/package.json`);
  assert.equal(pkg.name, '@orqivo/desktop');
  assert.equal(pkg.private, true);
  assert.match(
    pkg.main ?? '',
    /out\/main\/index\.(js|cjs|mjs)$/,
    'main must point at the electron-vite main build',
  );
  for (const s of ['dev', 'dev:electron', 'build', 'lint', 'typecheck', 'test']) {
    assert.ok(nonEmpty(pkg.scripts?.[s]), `apps/desktop script "${s}" is missing`);
  }
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const required = [
    'react',
    'react-dom',
    '@tanstack/react-query',
    '@tanstack/react-router',
    'lucide-react',
    'tailwindcss',
    'electron',
    'electron-vite',
    'vite',
    'vitest',
    'jsdom',
    '@testing-library/react',
    '@testing-library/user-event',
  ];
  for (const d of required) assert.ok(deps[d], `apps/desktop must depend on ${d}`);
  assert.equal(deps['@orqivo/shared'], 'workspace:*');
  assert.equal(deps['@orqivo/ui'], 'workspace:*');
});

test('root exposes dev:electron, and pnpm may run the Electron install script', () => {
  assert.ok(
    nonEmpty(json('package.json').scripts?.['dev:electron']),
    'root script "dev:electron" is missing',
  );
  assert.match(
    read('pnpm-workspace.yaml'),
    /allowBuilds:[\s\S]*\belectron['"]?\s*:\s*true/,
    'pnpm-workspace.yaml must allow the electron build script (allowBuilds)',
  );
});

test('electron-vite layout: main, preload, renderer entry points', () => {
  for (const p of [
    'electron.vite.config.ts',
    'src/main/index.ts',
    'src/main/window-options.ts',
    'src/preload/index.ts',
    'src/renderer/index.html',
    'src/renderer/src/main.tsx',
    'src/renderer/src/App.tsx',
    'src/renderer/src/history.ts',
  ]) {
    assert.ok(has(`${app}/${p}`), `${app}/${p} is missing`);
  }
  assert.match(
    read(`${app}/src/main/index.ts`),
    /createMainWindowOptions/,
    'main must build its window from createMainWindowOptions',
  );
  const html = read(`${app}/src/renderer/index.html`);
  assert.match(html, /<html[^>]*\blang="en"/, 'index.html needs <html lang="en">');
  assert.match(html, /<title>[^<]*Orqivo[^<]*<\/title>/, 'index.html needs a <title> with Orqivo');
});

test('no main or preload code turns Electron security off', () => {
  const banned = [
    /nodeIntegration\s*:\s*true/,
    /contextIsolation\s*:\s*false/,
    /sandbox\s*:\s*false/,
    /webSecurity\s*:\s*false/,
  ];
  const hits = [];
  for (const f of [...sourceFiles(`${app}/src/main`), ...sourceFiles(`${app}/src/preload`)]) {
    const src = read(f);
    for (const re of banned) if (re.test(src)) hits.push(`${f}: ${re}`);
  }
  assert.deepEqual(hits, []);
});

test('renderer runs standalone on http://localhost:5173 (strict port)', () => {
  assert.ok(
    has(`${app}/vite.config.ts`),
    `${app}/vite.config.ts (standalone renderer + Vitest) is missing`,
  );
  const cfg = read(`${app}/vite.config.ts`);
  assert.match(cfg, /5173/);
  assert.match(cfg, /strictPort\s*:\s*true/);
});

test('renderer stack is wired: Tailwind, shadcn, TanStack Router (file routes) + Query', () => {
  assert.ok(has(`${app}/components.json`), 'shadcn components.json is missing (run shadcn init)');
  const renderer = sourceFiles(`${app}/src/renderer/src`);
  const css = readdirSync(join(root, `${app}/src/renderer/src`), { recursive: true })
    .filter((f) => String(f).endsWith('.css'))
    .map((f) => read(`${app}/src/renderer/src/${String(f).replaceAll('\\', '/')}`))
    .join('\n');
  assert.match(
    css,
    /@import\s+['"]tailwindcss['"]/,
    'a renderer stylesheet must @import "tailwindcss"',
  );
  assert.ok(has(`${app}/src/renderer/src/routes/__root.tsx`), 'routes/__root.tsx is missing');
  // Home: routes/index.tsx, or inside the app-shell layout (routes/_app/index.tsx) since C04.
  assert.ok(
    has(`${app}/src/renderer/src/routes/index.tsx`) ||
      has(`${app}/src/renderer/src/routes/_app/index.tsx`),
    'home route (routes/index.tsx or routes/_app/index.tsx) is missing',
  );
  assert.ok(
    has(`${app}/src/renderer/src/routeTree.gen.ts`),
    'generated routeTree.gen.ts must be committed',
  );
  const all = renderer.map(read).join('\n');
  assert.match(all, /QueryClientProvider/, 'TanStack Query provider is not mounted');
  assert.match(all, /createHashHistory/, 'history.ts must use hash history under file:');
  assert.match(all, /@orqivo\/shared/, 'the renderer should take APP_NAME from @orqivo/shared');
});

test('renderer code never imports electron or Node built-ins', () => {
  const hits = sourceFiles(`${app}/src/renderer/src`).filter((f) =>
    /from\s+['"](electron|node:[^'"]+|fs|path|child_process)['"]/.test(read(f)),
  );
  assert.deepEqual(hits, []);
});
