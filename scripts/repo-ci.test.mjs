// Repo guardrails for E2E tooling, CI and docs (chunk C01). Run with: node --test "scripts/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const has = (p) => existsSync(join(root, p));
const read = (p) => readFileSync(join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;

test('root and turbo expose test:e2e and test:visual (never cached)', () => {
  const pkg = json('package.json');
  for (const s of ['test:e2e', 'test:visual']) {
    assert.ok(nonEmpty(pkg.scripts?.[s]), `root script "${s}" is missing`);
  }
  const turbo = json('turbo.json');
  for (const t of ['test:e2e', 'test:visual']) {
    assert.ok(turbo.tasks?.[t], `turbo task "${t}" is missing`);
    assert.equal(turbo.tasks[t].cache, false, `turbo task "${t}" must not be cached`);
  }
});

test('apps/desktop runs Playwright against the dev server on 5173', () => {
  const pkg = json('apps/desktop/package.json');
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  assert.ok(deps['@playwright/test'], '@playwright/test is missing');
  assert.ok(deps['@axe-core/playwright'], '@axe-core/playwright is missing');
  for (const s of ['test:e2e', 'test:visual']) {
    assert.ok(nonEmpty(pkg.scripts?.[s]), `apps/desktop script "${s}" is missing`);
  }
  assert.ok(
    has('apps/desktop/playwright.config.ts'),
    'apps/desktop/playwright.config.ts is missing',
  );
  const cfg = read('apps/desktop/playwright.config.ts');
  assert.match(cfg, /webServer/);
  assert.match(cfg, /5173/);
  assert.match(cfg, /reuseExistingServer/);
  assert.match(cfg, /e2e/);
});

test('CI workflow runs lint, typecheck, unit and E2E, and keeps the report on failure', () => {
  const p = '.github/workflows/ci.yml';
  assert.ok(has(p), `${p} is missing`);
  const ci = read(p);
  assert.match(ci, /\bpush\b/, 'CI must run on push');
  assert.match(ci, /\bpull_request\b/, 'CI must run on pull_request');
  assert.match(
    ci,
    /permissions:\s*\n\s+contents:\s*read/,
    'CI should run with read-only contents permission',
  );
  assert.match(ci, /uses:\s*pnpm\/action-setup@/);
  assert.match(ci, /uses:\s*actions\/setup-node@/);
  assert.match(ci, /node-version-file:\s*['"]?\.nvmrc/);
  assert.match(ci, /cache:\s*['"]?pnpm/);
  assert.match(ci, /pnpm install --frozen-lockfile/);
  for (const step of ['pnpm lint', 'pnpm typecheck', 'pnpm test', 'pnpm test:e2e']) {
    // steps are plain words, so no regex escaping is needed; "pnpm test" must not match "pnpm test:e2e"
    const re = new RegExp(step + '(?=\\s|$|[\'"])', 'm');
    assert.match(ci, re, `CI must run "${step}"`);
  }
  assert.match(ci, /playwright install --with-deps chromium/);
  assert.match(ci, /uses:\s*actions\/upload-artifact@/);
  assert.match(ci, /if:\s*\$?\{?\{?\s*failure\(\)/, 'the report upload must run on failure()');
  assert.match(ci, /playwright-report/);
});

test('every GitHub Action is pinned to a version tag or commit SHA', () => {
  const refs = [...read('.github/workflows/ci.yml').matchAll(/uses:\s*([^\s#]+)/g)].map(
    (m) => m[1],
  );
  assert.ok(refs.length > 0);
  const bad = refs.filter((r) => !/@(v\d+(\.\d+){0,2}|[0-9a-f]{40})$/.test(r));
  assert.deepEqual(bad, [], `floating action refs: ${bad.join(', ')}`);
});

test('README has a Develop section with the everyday commands', () => {
  const readme = read('README.md');
  const start = readme.search(/^## Develop\b/m);
  assert.ok(start >= 0, 'README.md needs a "## Develop" section');
  const rest = readme.slice(start + 3);
  const next = rest.search(/^## /m);
  const section = next >= 0 ? rest.slice(0, next) : rest;
  const cmds = ['pnpm install', 'pnpm dev', 'pnpm dev:electron', 'pnpm test', 'pnpm test:e2e'];
  for (const cmd of [...cmds, 'pnpm lint', 'pnpm typecheck']) {
    assert.ok(section.includes(cmd), `Develop section should mention "${cmd}"`);
  }
});
