# C01 · Monorepo scaffold (frontend-first) + test tooling + CI

| | |
|---|---|
| Phase | Phase 0 · Setup |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 1–2 sessions |
| Depends on | [C00](../phase-0-setup/C00-lock-decisions.md) |
| Tests | F00 ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C01](../PROMPTS.md#c01) |

## Goal
A pnpm + Turborepo monorepo where the desktop renderer runs in a browser on mock data, with lint, typecheck, unit tests and E2E tests running in CI.

## Why
Everything else builds on it. Running the renderer in a plain browser keeps the prototype fast to iterate and easy to test.

## Read first
- `docs/ARCHITECTURE.html`: Repository structure (§14), Tech stack (§13), Desktop app internals (§4)
- `specs/TESTING.md`
- `specs/ROADMAP.md` → Frontend stack

## Scope
- pnpm workspaces + Turborepo pipelines: `build`, `dev`, `lint`, `typecheck`, `test`, `test:e2e`, `test:visual`.
- `tsconfig.base.json` (strict), ESLint + Prettier, `.editorconfig`, `.nvmrc` (Node LTS), `.gitignore`.
- `apps/desktop` with the electron-vite layout (`src/main`, `src/preload`, `src/renderer`). During Phase 1 the renderer **also runs standalone**: `pnpm dev` → http://localhost:5173 with the mock client; `pnpm dev:electron` shows the same renderer in an Electron window (contextIsolation on, nodeIntegration off).
- Empty packages with build/test wiring: `packages/ui`, `packages/shared`, `packages/mock`. (core, runtime, db, entitlements, templates, mcp-servers come in Phase 2.)
- Renderer stack from the ROADMAP table: React + TypeScript + Vite, Tailwind CSS, shadcn/ui (Radix), TanStack Query, TanStack Router, lucide icons.
- Tests: Vitest + React Testing Library + user-event; Playwright against the dev/preview server with `@axe-core/playwright`.
- GitHub Actions CI on push/PR: install (cached), lint, typecheck, unit, E2E (Chromium), upload Playwright report on failure.
- Pin exact versions. Check each tool’s current docs (Context7) before writing config; don’t rely on memory for APIs.

## Out of scope
- Design tokens and components (C02).
- Real main-process features and IPC (C16).

## Deliverables
- Root configs
- `apps/desktop` skeleton
- `packages/{ui,shared,mock}` skeletons
- `.github/workflows/ci.yml`
- Root README “Develop” section

## Progress
- [x] pnpm workspace + Turborepo pipelines
- [x] Shared TS / ESLint / Prettier configs
- [x] apps/desktop via electron-vite; renderer runs in browser and in Electron (browser verified; Electron window not opened yet, see Handoff)
- [x] Renderer stack installed (React, Tailwind, shadcn/ui init, TanStack Query, TanStack Router, icons)
- [x] Vitest + RTL with one sample test (6 desktop tests + 5 package tests)
- [x] Playwright with smoke test + axe check (F00, runs in CI)
- [x] CI workflow green ([run 46292692884](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46292692884))
- [x] README “Develop” section

## Done when
- [x] `pnpm i && pnpm dev` shows an “Orqivo” placeholder at http://localhost:5173. (Served locally, checked with curl; F00 renders it in CI.)
- [x] `pnpm dev:electron` opens it in Electron with contextIsolation on and nodeIntegration off. Owner confirmed on 2026-11-30 (window titled "Orqivo", placeholder rendered, dark mode following the system). The options are held by `window-options.test.ts` (contextIsolation, nodeIntegration off, sandbox on).
- [x] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` pass locally and in CI. (On the owner's machine `test:e2e` runs in CI only, the owner's choice; everything else passes locally too.)

## Handoff notes

### 2026-11-30 · Claude
**What changed.** Scaffold on branch `c01-monorepo-scaffold` (pushed; not merged into `main`). Commit `7040a43`.
- Root: pnpm 11.3.0 workspace + Turborepo 2.11 (`dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `test:visual`), strict `tsconfig.base.json`, one ESLint 10 flat config, Prettier, `.editorconfig`, `.gitattributes` (LF), `.nvmrc` = 26.
- `packages/{ui,shared,mock}`: just-in-time TS packages (`exports` → `src/index.ts`, no build step). `ui` has `cn()`, `shared` has `APP_NAME`, `mock` is a placeholder that imports `shared`.
- `apps/desktop` (electron-vite 6, Electron 45.5, Vite 8.4, React 19.3, Tailwind 4.3, TanStack Router 1.170 file routes + Query 5.108, lucide). `pnpm dev` = standalone renderer on :5173 (strict port); `pnpm dev:electron` = Electron.
- Tests: Vitest + RTL (`window-options`, `history`, `App`), Playwright + axe F00, and `scripts/*.test.mjs` repo guardrails (exact pins, scripts, layout, Electron security flags, CI shape). `pnpm test` runs both.
- CI `.github/workflows/ci.yml`: install (frozen) → lint → format → typecheck → test → build → Playwright Chromium → E2E; report uploaded on failure.

**Decisions (within the confirmed stack).**
- **TypeScript 6.0.3, not 7.x.** typescript-eslint 8.74 requires `typescript <6.1.0`. Revisit when typescript-eslint supports TS 7.
- **`apps/desktop` is CommonJS** (no `"type": "module"`): a sandboxed preload can't be ESM, so main and preload build to CJS `out/*/index.js`. `sandbox: true` is set explicitly (the electron-vite template uses `false`).
- **History:** hash history when loaded from `file:` (packaged Electron), browser history on the dev server (`history.ts`).
- **shadcn:** `components.json` in `apps/desktop`, style **`radix-nova`**. Base UI became shadcn's default in July 2026; the roadmap says Radix. `utils` alias → `@orqivo/ui`. No components added. C02 may move to shadcn's monorepo layout (components in `packages/ui`).
- **One renderer config** (`vite.renderer.ts`) shared by `vite.config.ts` and `electron.vite.config.ts`. Vitest runs from the package root so `src/main` tests are included; Playwright specs under `e2e/` are not.
- **Playwright projects** `e2e` and `visual` (`test:visual` passes with no tests until C02 adds baselines).
- **Favicon** (`src/renderer/public/favicon.svg`, neon green on charcoal), partly so F00 has no 404 console error.

**Gotchas.**
- pnpm 11 enforces a 24 h minimum release age and adds `minimumReleaseAgeExclude` entries by itself when you pin a fresh version. Pin the previous version instead of keeping the exemption (done for router-plugin 1.169.0 and lucide-react 1.83.0).
- pnpm 11 uses `allowBuilds` (not `onlyBuiltDependencies`); electron + esbuild are allowed. The Electron binary downloads lazily on first `require('electron')`.
- `core.autocrlf=true` on this machine: Prettier uses `endOfLine: auto`, and `.gitattributes` keeps LF in the repo.
- Vite dev injects an inline React-refresh script, so a strict CSP (`script-src 'self'`) breaks `pnpm dev`. For C16, apply a CSP to the production build only, or allow it in dev.
- The renderer ships as one ~880 KB chunk. Fine for now; look at splitting in C04/C14.
- Playwright never runs on the owner's Windows machine (fresh-profile account-lockout risk). Prove E2E by pushing the branch and reading CI.

**Next step.** ~~Owner: run `pnpm dev:electron` once.~~ Done 2026-11-30, the window opens. C01 ✅. Merge `c01-monorepo-scaffold` into `main`, then start C02 (design system) and C03 (mock backend) in parallel. The window and taskbar still use Electron's default icon; the app icon belongs to C25 (packaging).
