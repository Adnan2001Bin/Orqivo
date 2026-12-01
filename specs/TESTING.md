# Testing plan

Tests define “done” for every chunk. A chunk is ✅ only when its tests pass in CI.

## Layers

| Layer | Tool | What it covers | Where |
|---|---|---|---|
| Unit | Vitest | pure logic: zod schemas, scenario engine (virtual clock), graph validation, theme presets, later policy engine | `packages/*/src/**/*.test.ts` |
| Component | Vitest + React Testing Library + user-event | components and hooks: states, keyboard, a11y roles | next to the component (`*.test.tsx`) |
| Contract | Vitest | every `MockClient` response validates against `packages/shared` schemas; later the real core passes the same tests | `packages/mock/test/contract.test.ts` |
| E2E | Playwright | user flows F00–F21 against the renderer in a browser (`pnpm dev` / preview build) on deterministic mock scenarios | `apps/desktop/e2e/*.spec.ts` |
| Visual | Playwright screenshots | key screens × dark/light (Phoenix), gallery × styles | `apps/desktop/e2e/visual/` |
| Accessibility | `@axe-core/playwright` | no serious/critical violations on every route | inside E2E specs |
| Electron E2E | Playwright `_electron` | from C16: app boots, IPC works, same flows on Electron | `apps/desktop/e2e-electron/` |
| Security | Vitest (table-driven) | from C20: protected paths, command denylist, outside-workspace, injection cases | `packages/core/test/policy/` |

## Commands (set up in C01)

| Command | Runs |
|---|---|
| `pnpm test` | unit + component + contract (all packages, via Turborepo), then the repo guardrails `scripts/*.test.mjs` (exact version pins, scripts, layout, Electron security flags, CI shape) |
| `pnpm test:e2e` | Playwright E2E + axe, project `e2e` (starts the dev server on :5173) |
| `pnpm test:visual` | screenshot comparisons, project `visual` (`apps/desktop/e2e/visual/`); `--update-snapshots` only when a change is intended and reviewed |
| `pnpm lint` · `pnpm format:check` · `pnpm typecheck` | ESLint · Prettier · tsc |

CI (`.github/workflows/ci.yml`) runs lint, format, typecheck, `test`, build, `test:e2e` and the visual project on every push and PR, and uploads the Playwright report when something fails.

**Visual baselines are made in CI** (Linux screenshots; the owner's machine never runs Playwright). CI runs the visual project with `--update-snapshots=missing`: a missing baseline is written, uploaded as the `visual-baselines` artifact, and the job fails until it's committed. To add or refresh baselines: push, download the artifact (`gh run download <run-id> -n visual-baselines -D apps/desktop/e2e/visual`), review the PNGs, commit. A changed screen with an existing baseline fails as a normal diff; delete the old PNG to have CI write a new one after review.

**On the owner's Windows machine, Playwright runs in CI only** (owner's choice, 2026-11-29): launching a browser with a fresh profile can trigger Windows login attempts that lock the account. Locally, verify with unit/component tests, `pnpm build` and the dev server; prove E2E flows by pushing the chunk branch and reading the CI run.

## Conventions

- **Deterministic mocks.** E2E runs the mock with `?scenario=<id>&speed=instant&seed=1` (or the equivalent dev hook) so streams and timers don’t make tests flaky. Never wait on real time; wait on UI state.
- **Selectors:** prefer roles and labels (`getByRole`, `getByLabel`); use `data-testid` only for things without an accessible name.
- **One flow per spec file**, named after the flow ID: `F09-approve-and-revert.spec.ts`.
- **Visual baselines** only for stable screens; review image diffs before updating snapshots.
- **No real secrets in tests or fixtures.** Real runtime fixtures (C15) are scrubbed.
- **Report honestly**: if a test is skipped or flaky, say so in the Session log and in the flow tracker below.

## E2E flow tracker

Update the status when a flow is written (🟨) and when it passes in CI (✅).

| Flow | What it proves | Chunk | Status | Spec file |
|---|---|---|---|---|
| F00 | Smoke: app loads, axe passes on Home (placeholder in C01, the shell from C04) | C01 | ✅ (C04 update passes in CI) | `apps/desktop/e2e/F00-smoke.spec.ts` |
| F01 | Every route renders without console errors | C04 | ✅ in CI (27 routes in the right frame, nav, back, not found in the shell, runtime pill, Ctrl K, axe on the shell dark/light) | `apps/desktop/e2e/F01-routes.spec.ts` |
| F02 | Theme: style / mode / accent / overrides change and persist | C02, C04 | 🟨 C02 part ✅ in CI (gallery: live restyle, persist, reset, axe × 3 themes); C04 part ✅ in CI (Settings › Appearance persists across reload + axe) | `apps/desktop/e2e/F02-theme.spec.ts` |
| F03 | Stop all (confirm) cancels running tasks | C04, C08 | 🟨 C04 shell part ✅ in CI (button, Ctrl+Shift+., palette, Keep running); C08 adds the Session page | `apps/desktop/e2e/F03-stop-all.spec.ts` |
| F04 | Onboarding end to end → running first session | C05 | ✅ in CI ([run 46654567307](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46654567307)): fresh install → key (invalid → error) → Build software → Full-Stack Dev Team in furniture-shop → session T-1; Read-only agents; no Claude.ai credential fields; empty states; axe per step | `apps/desktop/e2e/F04-onboarding.spec.ts` |
| F05 | Create a task from Home → session opens and streams | C06, C08 | ✅ in CI (C06 Home part + C08 full session: conversation streams, Changes panel shows) | `apps/desktop/e2e/F05-home-task.spec.ts` |
| F06 | Failed task → detail → retry | C06 | ✅ in CI (S3 → Why it failed → grant write → Retry → Running → Completed; axe on Tasks + drawer; CSV export) | `apps/desktop/e2e/F06-task-retry.spec.ts` |
| F07 | Create / edit / delete an agent | C07 | ✅ in CI (create/edit/delete, protected paths locked, sandbox test panel, axe on table + builder tabs) | `apps/desktop/e2e/F07-agents.spec.ts` |
| F08 | Session: answer an agent question | C08 | ✅ in CI | `apps/desktop/e2e/F08-question.spec.ts` |
| F09 | Session: approve an edit → change listed → revert | C08 | ✅ in CI | `apps/desktop/e2e/F09-approve-and-revert.spec.ts` |
| F10 | Session: deny with note; cancel; retry | C08 | ✅ in CI | `apps/desktop/e2e/F10-deny-cancel-retry.spec.ts` |
| F11 | Inbox: approve resumes the session; always-allow creates a rule | C09 | ✅ in CI ([run 46644434195](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46644434195): approve from the Inbox → session report; always allow → rule; keyboard D/S; axe dark + light) | `apps/desktop/e2e/F11-inbox-approve.spec.ts` |
| F12 | Approval timeout auto-denies | C09 | ✅ in CI ([run 46644434195](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46644434195): Skip ahead → expired, auto-denied) | `apps/desktop/e2e/F12-approval-timeout.spec.ts` |
| F13 | Workspace folder access edit is reflected in the builder | C10 | ⬜ | |
| F14 | Memory suggestion approved into the right scope | C10 | ⬜ | |
| F15 | Connect an integration → tools selectable | C11 | ⬜ | |
| F16 | Install a template team → agents created | C11 | ⬜ | |
| F17 | Build and run a workflow with an approval node | C12 | ⬜ | |
| F18 | Monitoring renders and date range filters | C13 | ⬜ | |
| F19 | Add a protected path → audit entry | C13 | ⬜ | |
| F20 | Visual baselines: 8 key screens × dark/light | C02, C14 | 🟨 C02 part ✅ in CI: gallery × Phoenix dark / Phoenix light / Classic dark; C14 adds the 8 key screens | `apps/desktop/e2e/visual/F20-gallery.spec.ts` |
| F21 | Accessibility: no serious axe violations on any route | C14 | ⬜ | |

Phase 2 re-runs F03–F19 on Electron against the real core with a record/replay runtime (C23).
