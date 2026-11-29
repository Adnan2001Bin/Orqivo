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
- [ ] pnpm workspace + Turborepo pipelines
- [ ] Shared TS / ESLint / Prettier configs
- [ ] apps/desktop via electron-vite; renderer runs in browser and in Electron
- [ ] Renderer stack installed (React, Tailwind, shadcn/ui init, TanStack Query, TanStack Router, icons)
- [ ] Vitest + RTL with one sample test
- [ ] Playwright with smoke test + axe check
- [ ] CI workflow green
- [ ] README “Develop” section

## Done when
- [ ] `pnpm i && pnpm dev` shows an “Orqivo” placeholder at http://localhost:5173.
- [ ] `pnpm dev:electron` opens it in Electron with contextIsolation on and nodeIntegration off.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` pass locally and in CI.

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
