// Repo guardrails for the workspace root (chunk C01). Run with: node --test "scripts/*.test.mjs"
// Plain node:test, no dependencies, so it works before `pnpm install`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const has = (p) => existsSync(join(root, p));
const read = (p) => readFileSync(join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;

const PACKAGES = ['ui', 'shared', 'mock'];

function workspaceManifests() {
  const out = ['package.json'];
  for (const dir of ['apps', 'packages']) {
    if (!has(dir)) continue;
    for (const name of readdirSync(join(root, dir))) {
      const p = `${dir}/${name}/package.json`;
      if (has(p)) out.push(p);
    }
  }
  return out;
}

test('root package.json is a private pnpm workspace root with the core scripts', () => {
  const pkg = json('package.json');
  assert.equal(pkg.private, true, 'root package.json must be private');
  assert.match(
    pkg.packageManager ?? '',
    /^pnpm@\d+\.\d+\.\d+$/,
    'packageManager must pin an exact pnpm version',
  );
  for (const s of ['dev', 'build', 'lint', 'typecheck', 'test', 'test:repo', 'format:check']) {
    assert.ok(nonEmpty(pkg.scripts?.[s]), `root script "${s}" is missing`);
  }
  assert.match(
    pkg.scripts['test:repo'],
    /node --test/,
    'test:repo must run the node:test repo checks',
  );
  assert.match(pkg.scripts.test, /test:repo/, 'root "test" must also run test:repo');
});

test('pnpm-workspace.yaml covers apps/* and packages/*', () => {
  assert.ok(has('pnpm-workspace.yaml'));
  const ws = read('pnpm-workspace.yaml');
  assert.match(ws, /['"]?apps\/\*['"]?/);
  assert.match(ws, /['"]?packages\/\*['"]?/);
  assert.ok(has('pnpm-lock.yaml'), 'pnpm-lock.yaml must be committed');
});

test('turbo.json defines the pipelines', () => {
  const turbo = json('turbo.json');
  assert.ok(turbo.tasks, 'turbo.json must use the "tasks" key (Turborepo 2+)');
  for (const t of ['build', 'dev', 'lint', 'typecheck', 'test']) {
    assert.ok(turbo.tasks[t], `turbo task "${t}" is missing`);
  }
  assert.equal(turbo.tasks.dev.persistent, true, 'dev must be persistent');
  assert.equal(turbo.tasks.dev.cache, false, 'dev must not be cached');
});

test('tsconfig.base.json is strict (plain JSON, no comments)', () => {
  const ts = json('tsconfig.base.json');
  assert.equal(ts.compilerOptions?.strict, true);
});

test('.nvmrc pins an even-numbered (LTS line) Node major >= 24', () => {
  const v = read('.nvmrc').trim();
  const m = v.match(/^v?(\d+)/);
  assert.ok(m, `.nvmrc must start with a Node version, got "${v}"`);
  const major = Number(m[1]);
  assert.ok(major >= 24 && major % 2 === 0, `.nvmrc major ${major} is not an LTS line >= 24`);
});

test('editor, git, prettier and eslint configs exist', () => {
  assert.match(read('.editorconfig'), /root\s*=\s*true/);
  const gi = read('.gitignore');
  for (const entry of [
    'node_modules',
    'dist',
    'out',
    '.turbo',
    'coverage',
    'playwright-report',
    'test-results',
  ]) {
    assert.ok(gi.includes(entry), `.gitignore must ignore ${entry}`);
  }
  const prettier = [
    '.prettierrc',
    '.prettierrc.json',
    'prettier.config.js',
    'prettier.config.mjs',
    'prettier.config.cjs',
  ];
  assert.ok(prettier.some(has), 'a Prettier config file is missing');
  assert.ok(has('.prettierignore'), '.prettierignore is missing');
  const eslint = [
    'eslint.config.js',
    'eslint.config.mjs',
    'eslint.config.cjs',
    'eslint.config.ts',
    'eslint.config.mts',
  ];
  assert.ok(eslint.some(has), 'a root ESLint flat config is missing');
});

test('packages ui, shared and mock are just-in-time TS packages with lint/typecheck/test', () => {
  for (const name of PACKAGES) {
    const dir = `packages/${name}`;
    const pkg = json(`${dir}/package.json`);
    assert.equal(pkg.name, `@orqivo/${name}`);
    assert.equal(pkg.private, true, `${pkg.name} must be private`);
    for (const s of ['lint', 'typecheck', 'test']) {
      assert.ok(nonEmpty(pkg.scripts?.[s]), `${pkg.name} script "${s}" is missing`);
    }
    const entry = JSON.stringify(pkg.exports ?? pkg.main ?? '');
    assert.match(entry, /src\/index\.ts/, `${pkg.name} must export its TS source (src/index.ts)`);
    assert.ok(has(`${dir}/src/index.ts`), `${dir}/src/index.ts is missing`);
    assert.match(
      read(`${dir}/tsconfig.json`),
      /tsconfig\.base\.json/,
      `${dir}/tsconfig.json must extend the base`,
    );
  }
  const mock = json('packages/mock/package.json');
  assert.equal(
    { ...mock.dependencies, ...mock.devDependencies }['@orqivo/shared'],
    'workspace:*',
    '@orqivo/mock must depend on @orqivo/shared via workspace:*',
  );
});

test('every dependency is pinned to an exact version (no ^, ~, ranges, tags or catalogs)', () => {
  const exact = /^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?|workspace:\*)$/;
  const bad = [];
  for (const file of workspaceManifests()) {
    const pkg = json(file);
    for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      for (const [dep, version] of Object.entries(pkg[field] ?? {})) {
        if (!exact.test(version)) bad.push(`${file} ${field}.${dep} = "${version}"`);
      }
    }
  }
  assert.deepEqual(bad, [], `unpinned versions:\n${bad.join('\n')}`);
});
