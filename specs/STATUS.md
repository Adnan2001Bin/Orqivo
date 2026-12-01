# Orqivo · Project status

> **Every session starts here.** Read this file, then the spec of the chunk you’re working on. Update it before you stop. The protocol is in [README.md](README.md).
>
> Legend: ⬜ Todo · 👉 Next · 🟨 In progress · 🔁 Needs owner review · ✅ Done · ⛔ Blocked

_Last updated: 2026-12-01 by Claude (C05 needs owner review)_

## Snapshot

| | |
|---|---|
| Current phase | Phase 1 · Frontend prototype |
| In progress | **C05** Onboarding 🔁 on `c05-onboarding`: CI green ([run 46654567307](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46654567307)), waiting for owner review |
| Next | Owner tries `/?fresh=1` → approve C05 → merge. Then C10, C11, C12, C13 (all unblocked) |
| Next milestone | **M1** Clickable prototype on mock data (end of Phase 1, chunk C14) |
| Blocked | C32 (mode C) waits on O1 |
| Branch / repo | `main` has C00–C04 + C06–C09. C05 is on `c05-onboarding` (pushed). |

## Done before tracking started

- ✅ **Planning & architecture**: `docs/ARCHITECTURE.html` v0.4 with system design, Claude connection policy, 18 wireframes, Phoenix theme (neon green) + Theme studio, 39 decision cards and the scope board.
- ✅ **Plan & tracking**: this folder (roadmap, specs, testing plan, session prompts).

## Phase 0 · Setup

Lock decisions, scaffold the monorepo, build the design system and the mock backend the whole UI runs on.

| ID | Chunk | Status | Depends | Tests | Updated | Next action / notes |
|---|---|---|---|---|---|---|
| C00 | [Lock decisions & export DECISIONS.md](phase-0-setup/C00-lock-decisions.md) | ✅ Done | — | — | 2026-11-29 | 35/39 confirmed, all as recommended; Frontend stack confirmed (TanStack Router). Open questions carried over (non-blocking) |
| C01 | [Monorepo scaffold (frontend-first) + test tooling + CI](phase-0-setup/C01-monorepo-scaffold.md) | ✅ Done | C00 | F00 | 2026-11-30 | CI green; owner confirmed `pnpm dev:electron`. Merged into `main` |
| C02 | [Design system & theme engine (`packages/ui`)](phase-0-setup/C02-design-system.md) | ✅ Done | C01 | F02 F20 | 2026-11-30 | CI green; owner approved (incl. `#696762`). Merged into `main` |
| C03 | [Mock backend, client contract & scenario engine](phase-0-setup/C03-mock-backend.md) | ✅ Done | C01 | unit | 2026-11-30 | CI green; owner approved. Merged into `main` |

## Phase 1 · Frontend prototype (mock data)

The real desktop UI, clickable end to end, on mock data with simulated behaviour, so the owner can try every feature before any backend exists.

| ID | Chunk | Status | Depends | Tests | Updated | Next action / notes |
|---|---|---|---|---|---|---|
| C04 | [App shell, navigation, command palette & settings frame](phase-1-frontend/C04-app-shell.md) | ✅ Done | C02, C03 | F01 F02 F03 | 2026-11-30 | CI green; owner approved. Merged into `main` |
| C05 | [Onboarding (template-first) & first-run empty states](phase-1-frontend/C05-onboarding.md) | 🔁 Needs owner review | C04 | F04 | 2026-12-01 | CI green ([run 46654567307](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46654567307): 70 E2E + 3 visual). Read-only on install + “Use template suggestions” (owner). Owner: try `/?fresh=1`, approve → merge |
| C06 | [Home (control center) & Tasks](phase-1-frontend/C06-home-tasks.md) | ✅ Done | C04 | F05 F06 | 2026-11-30 | Owner approved; merged into `main`. Session page is a stub until C08 |
| C07 | [Agents (dense table) & agent builder](phase-1-frontend/C07-agents-builder.md) | ✅ Done | C04 | F07 | 2026-12-01 | Playwriter pass in Brave + CI green; owner OK'd merge. Merged into `main` |
| C08 | [Agent session (the core experience)](phase-1-frontend/C08-agent-session.md) | ✅ Done | C06, C07 | F08 F09 F10 F05 | 2026-12-01 | Owner approved; CI green; merged into `main` |
| C09 | [Inbox, approvals & notifications](phase-1-frontend/C09-inbox-approvals.md) | ✅ Done | C08 | F11 F12 | 2026-12-01 | Owner approved (R = open session); CI green ([run 46645802991](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46645802991)); merged into `main` |
| C10 | [Workspaces & memory](phase-1-frontend/C10-workspaces-memory.md) | ⬜ Todo | C04 | F13 F14 | — |  |
| C11 | [Integrations & marketplace](phase-1-frontend/C11-integrations-marketplace.md) | ⬜ Todo | C07 | F15 F16 | — |  |
| C12 | [Workflows (builder + runs on the mock engine)](phase-1-frontend/C12-workflows-ui.md) | 👉 Next | C08, C09 | F17 | — |  |
| C13 | [Monitoring dashboard & settings pages](phase-1-frontend/C13-monitoring-settings.md) | ⬜ Todo | C04 | F18 F19 | — |  |
| C14 | [Prototype polish, feature tour & owner review (M1)](phase-1-frontend/C14-prototype-review.md) | ⬜ Todo | C05, C06, C07, C08, C09, C10, C11, C12, C13 | F20 F21 | — | Added (owner): onboarding first task as a workspace-agnostic S1 variant |

## Phase 2 · Local Core (make it real)

Electron + IPC + SQLite + Claude runtime + policy engine, then swap the mock client for the real one screen by screen.

| ID | Chunk | Status | Depends | Tests | Updated | Next action / notes |
|---|---|---|---|---|---|---|
| C15 | [Spike: Agent SDK runtime + permission round-trip](phase-2-local-core/C15-spike-agent-sdk.md) | ⬜ Todo | C03 | — | — |  |
| C16 | [Electron shell hardening & typed IPC bridge](phase-2-local-core/C16-electron-ipc.md) | ⬜ Todo | C14, C15 | — | — |  |
| C17 | [Local database & event log](phase-2-local-core/C17-local-db.md) | ⬜ Todo | C16 | — | — |  |
| C18 | [Claude connection (mode A) & runtime manager](phase-2-local-core/C18-claude-connection.md) | ⬜ Todo | C16 | — | — |  |
| C19 | [Sessions: RuntimeAdapter, Agent SDK adapter, orchestrator, context composer](phase-2-local-core/C19-sessions-runtime.md) | ⬜ Todo | C17, C18 | — | — |  |
| C20 | [Policy engine, approvals, audit & Stop all (real)](phase-2-local-core/C20-policy-approvals.md) | ⬜ Todo | C19 | — | — |  |
| C21 | [Workspace service: folders, access, git checkpoints, diffs](phase-2-local-core/C21-workspace-service.md) | ⬜ Todo | C17 | — | — |  |
| C22 | [Memory service, template installer & MCP hub](phase-2-local-core/C22-memory-templates-mcp.md) | ⬜ Todo | C19, C20 | — | — |  |
| C23 | [Wire the prototype to the real core (M2)](phase-2-local-core/C23-wire-real-core.md) | ⬜ Todo | C20, C21, C22 | — | — |  |

## Phase 3 · Free beta launch

Accounts, entitlements (free_beta), installers, auto-update, website, beta QA.

| ID | Chunk | Status | Depends | Tests | Updated | Next action / notes |
|---|---|---|---|---|---|---|
| C24 | [Accounts, entitlements & thin cloud (Supabase)](phase-3-beta/C24-accounts-entitlements.md) | ⬜ Todo | C23 | — | — |  |
| C25 | [Packaging, signing & auto-update](phase-3-beta/C25-packaging-release.md) | ⬜ Todo | C23 | — | — |  |
| C26 | [Website (Next.js)](phase-3-beta/C26-website.md) | ⬜ Todo | C02 | — | — |  |
| C27 | [Beta readiness & launch (M3)](phase-3-beta/C27-beta-readiness.md) | ⬜ Todo | C24, C25, C26 | — | — |  |

## Phase 4 · Free v1.x

Real workflow engine, more integrations, monitoring on real metrics, session extras, community templates.

| ID | Chunk | Status | Depends | Tests | Updated | Next action / notes |
|---|---|---|---|---|---|---|
| C28 | [Workflow engine + scheduler (real)](phase-4-v1/C28-workflow-engine.md) | ⬜ Todo | C23 | — | — |  |
| C29 | [Integrations v1](phase-4-v1/C29-integrations-v1.md) | ⬜ Todo | C22 | — | — |  |
| C30 | [Monitoring on real metrics + session extras](phase-4-v1/C30-monitoring-session-extras.md) | ⬜ Todo | C23 | — | — |  |
| C31 | [Community templates & web account](phase-4-v1/C31-community-web-account.md) | ⬜ Todo | C24 | — | — |  |
| C32 | [Mode C: own Claude Code sign-in (gated)](phase-4-v1/C32-mode-c-claude-code.md) | ⛔ Blocked | C19, O1 | — | — | Waits on O1 (legal / Anthropic) |

## Phase 5 · Paid plans

Billing and the paid feature set, switched on through can(feature).

| ID | Chunk | Status | Depends | Tests | Updated | Next action / notes |
|---|---|---|---|---|---|---|
| C33 | [Billing & plans (Paddle)](phase-5-paid/C33-billing.md) | ⬜ Todo | C24 | — | — |  |
| C34 | [Paid features](phase-5-paid/C34-paid-features.md) | ⬜ Todo | C33, C28 | — | — |  |
| C35 | [Cloud runners & run targets](phase-5-paid/C35-cloud-runners.md) | ⬜ Todo | C33 | — | — |  |
| C36 | [Sync, Team plan & mobile remote](phase-5-paid/C36-sync-team-mobile.md) | ⬜ Todo | C33 | — | — |  |

## Owner tasks (any time, in parallel)

| ID | Task | Status | Blocks |
|---|---|---|---|
| O1 | [Legal & Anthropic: Commercial Terms, mode C question](owner/O1-legal-anthropic.md) | ⬜ Todo | C32 (and any “use your Claude plan” marketing) |
| O2 | [Product name, domain & trademark check](owner/O2-name-domain.md) | ⬜ Todo | C26 launch |
| O3 | [10 user interviews](owner/O3-user-interviews.md) | ⬜ Todo | informs C14 review and Phase 2 priorities |

## Test summary

| Layer | Status |
|---|---|
| Unit (Vitest) | 292 passing (ui 71, shared 27, mock 46, desktop 148) + 20 repo guardrail checks, green in CI on `c05-onboarding` |
| E2E flows (Playwright) | F04 ✅ in CI on `c05-onboarding` (70 E2E + 3 visual, [run 46654567307](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46654567307)); the F01 `/onboarding` row now expects h1 “What should your agents help with?”. F11 ✅, F12 ✅ in CI on `c09-inbox-approvals` (67 E2E + 3 visual, [run 46644434195](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46644434195)). F00 ✅, F01 ✅, F02 ✅ (C02 + C04 parts), F03 shell part ✅: 48 E2E tests pass in CI on `c04-app-shell`; F20 C02 part ✅ (3 visual). F05 Home part ✅ + F06 ✅ in CI on `c06-home-tasks` (56 E2E + 3 visual, [run 46429977262](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46429977262)). F05 ✅, F08 ✅, F09 ✅, F10 ✅ in CI on `c08-agent-session` (64 E2E + 3 visual, [run 46639372626](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46639372626)). F07 ✅ in CI on `c07-agents-builder` (59 E2E + 3 visual, [run 46634747418](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46634747418)). F01 rows now expect h1 “T-142” (session) and “Dev Assistant” (edit agent). The list is in [TESTING.md](TESTING.md#e2e-flow-tracker) |
| Visual baselines | 3: `/dev/ui` gallery × Phoenix dark, Phoenix light, Classic dark (made in CI, reviewed, committed) |
| Accessibility (axe) | No serious/critical violations: F00 Home in the shell (light + dark), F01 shell (dark + light), Settings › Appearance and the `/dev/ui` gallery (Phoenix dark, Phoenix light, Classic dark). Unit tests check palette text contrast ≥ 4.5 |
| CI | GitHub Actions green on `c08-agent-session` ([run 46639372626](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46639372626): 64 E2E + 3 visual), now on `main`. E2E + visual run in CI only (owner's choice, Windows account-lockout risk) |

## Blockers & waiting on owner

- **O1**: legal / Anthropic answer needed before C32 (mode C) and before any “use your Claude plan” marketing.
- **Architecture page sync (owner, quick):** this already happened once. On 2026-11-29 a save from the stale page overwrote DECISIONS.md back to 18/39; Claude restored the committed 35/39. Before the next “💾 Save for Claude”, click **Import** and pick `docs/decisions/DECISIONS.md` (or click Confirm on the 17 cards).
- **Open questions (non-blocking):** first user, product name, mobile remote timing, cloud runners pricing. Answer them as notes in the page whenever you like. They feed C05/C14 and later phases, not C01.

## Session log (newest first)

| Date | Chunk | What happened | Next |
|---|---|---|---|
| 2026-12-01 | C05 | CI: run 1 F04 locators too loose (fixed, exact); run 2 axe caught a toast mid-animation (F04 now checks the empty state + dialog before any toast; tokens pass AA in unit tests); run 3 green ([run 46654567307](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46654567307): 70 E2E + 3 visual). F06 drawer axe flaked once (known, C14). C05 🔁 | Owner: try `/?fresh=1`, approve → merge |
| 2026-12-01 | C05 | Owner decisions: keep Read-only on install, and add **Use template suggestions** to the review step (raises the suggested agents in one click, shown in the review, Back to Read-only undoes it); generic first run OK, with the S1-variant first task added to C14 Progress. Fixed a racy session-title match in the RTL tests. 292 unit + 20 guardrails pass locally; lint/format/typecheck/build clean. Pushed `c05-onboarding` for CI (F04). C05 🟨 | CI → owner tries `/?fresh=1` → approve → merge |
| 2026-12-01 | C05 | Built template-first onboarding on `c05-onboarding`: 4 steps (mock account; Connect Claude with API key verify, subscription tokens refused, Claude Code card disabled, system check with fix-it states; six goals + team preview; folder tree → workspace, folder access, per-agent levels Read-only by default, first task) → session `T-1`. App pages redirect to onboarding until it's done; `?fresh=1` / dev panel First run. Contract: `connectApiKey`, `runSystemCheck`, `browseFolders`, `addWorkspace`, `installTemplate.permissionLevels`, settings `account` + `onboarding`; mock DB v3. Empty states on Agents, Tasks, Workspaces (Add folder). The RTL test found a real bug (verifying the key jumped to step 3); fixed by pinning the step in the URL. 290 unit + 20 guardrails; lint/format/typecheck/build clean. F04 E2E written (CI only). No Playwriter pass yet. C05 🟨 | Owner: OK to push → CI → try `/?fresh=1` → review |
| 2026-12-01 | C09 | Owner approved (accepts R = open session). CI green ([run 46645802991](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46645802991)). C09 ✅; `c09-inbox-approvals` fast-forward merged into `main` and pushed. | C05 / C10 / C11 / C12 / C13 when the owner says |
| 2026-12-01 | C09 | Second Playwriter pass (owner asked) on the current branch: D note focus, auto-advance guard, S → rule, R → session, dark mode, expiry via Skip ahead all OK; no app console errors; storage restored. Fixed `?filter=all` in Inbox URLs. Still 🔁 | Owner: try the Inbox, answer R-key question, approve → merge |
| 2026-12-01 | C09 | Owner said push. Run 1: auto-advance race (real bug, fixed), diff “+” line contrast in light mode (fixed for the Inbox and the session), F12 dev-panel timing (test). Run 2: lost first key after D (real bug: note now autofocuses). Run 3 green ([run 46644434195](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46644434195): 67 E2E + 3 visual); one retry in the existing F06 drawer axe check, noted for C14. C09 🔁 | Owner: try the Inbox, answer R-key question, approve → merge |
| 2026-12-01 | C09 | Built the unified Inbox (`/inbox`, `/inbox/$itemId`): list (needs-you first, filters with counts) + detail (why, policy chips, diff tabs / command / message preview, risk), Approve / Deny with note / Always allow → rule, keys A/D/S/R + J/K, auto-deny countdown on the mock clock, questions answered in place, failures with Retry, reports. Toast + OS notification when an agent starts waiting. Shared `rulePatternFor`/`ruleLabel`, `useBackendNow`. 265 unit + 20 guardrails pass; lint/format/typecheck/build clean. F11/F12 E2E written (CI only, not pushed); F01 `/inbox/A-1` expects h1 “Inbox”. Playwriter pass in Brave OK, storage restored. C09 🟨 | Owner: OK to push → CI → review |
| 2026-12-01 | C08 | Owner approved and OK'd the push. First CI run: 63/64, axe color-contrast in the session (tool-chip result text, “Something else…” button); fixed. CI green ([run 46639372626](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46639372626): 64 E2E + 3 visual). C08 ✅; `c08-agent-session` fast-forward merged into `main` and pushed. | C09 |
| 2026-12-01 | C08 | Built the full agent session: 3 panes (rich session list, conversation, changes), plan bar, tool calls, question card, inline approval with diffs + deny note + always allow, report, Chat/Terminal/Split, Stop/Retry, composer (suggestions, mode select, mic mock), changes panel (diffs, per-file revert, revert all, mock commit/PR). Contract: `plan` event, `diff` on `file.changed`. Fixed `?scenario=` double start in dev. 240 unit + 20 guardrails pass; F05 updated, F08/F09/F10 E2E written (CI only, not pushed). Playwriter pass in Brave: S1 answer → approve → revert, deny path, retry, split; no console errors; storage restored. C08 🟨 | Owner: OK to push → CI → review |
| 2026-12-01 | C07 | Playwriter pass in the owner's Brave: table, create/edit/reload, access tree, sandbox test, delete, light + dark, no console errors (storage restored). Polished header/team wrapping, test-panel blocked row, tab bar. CI green ([run 46634747418](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46634747418): 59 E2E + 3 visual). Owner OK'd: C07 ✅, `c07-agents-builder` fast-forward merged into `main` and pushed. | C08 |
| 2026-11-30 | C07 | Built the Agents page (dense table: sort, filters, teams panel, row menu with Delete confirm) and the builder (7 tabs, folder access tree with locked protected paths, permission levels with §7 rules, always-ask switches locked by level, command allowlist that refuses blocked commands, memory scopes, triggers, read-only sandbox test panel). Contract: `askBefore`, `memoryScopes`, `testAgent`, `isProtectedPath`; mock DB v2; protected paths can't be granted. 222 unit + 20 guardrails pass; lint/format/typecheck/build clean. F07 E2E written (CI only, not pushed); F01 edit-agent row now expects h1 “Dev Assistant”. No Playwriter pass yet. C07 🟨 | Owner: OK to push → CI → review |
| 2026-11-30 | C06 | Owner approved. C06 ✅; `c06-home-tasks` fast-forward merged into `main` and pushed. | C07 (or C05 / C10 / C13) when the owner says |
| 2026-11-30 | C06 | CI green ([run 46429977262](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46429977262)): 56 E2E (F00, F01, F02, F03, F05, F06, axe) + 3 visual, unit + guardrails. C06 🔁 | Owner: try Home + Tasks, approve, merge |
| 2026-11-30 | C06 | CI run 46429155247: unit green. E2E: 7 failed. (1) axe `label-content-name-mismatch` on Home: the KPI card links had aria-labels without their visible text (hit F00, F01 shell, F05 axe); labels removed. (2) F06 spec looked for the drawer by aria-label, but Radix names it from the title; spec fixed. F02 “Appearance persists” was flaky (passed on retry; C04 test, unchanged). | CI again |
| 2026-11-30 | C06 | Owner said push. CI run 46428817631 failed in unit tests: it was the intermittent failure, now identified. The F05 RTL test read the session h1 before the title loaded (id only). Fixed the test to wait for the full title; the app was fine. E2E did not run on that attempt. | CI again → owner review |
| 2026-11-30 | C06 | Built Home (greeting + live status line, composer → createTask → session, quick tiles, KPI cards linking to filtered Tasks, active agents with Stop/Open, Needs you, live activity from audit + task events) and Tasks (grouped by status, URL filters, CSV export, detail drawer with timeline, why-it-failed + “Grant write access”, artifacts, Retry/Cancel/Open/Export). Session route is a stub with a live event log until C08. 180 unit + 20 guardrails pass; lint/format/typecheck/build clean. E2E F05/F06 written, not run (CI only, not pushed). Then a Playwriter pass in the owner's Brave (dev server): Home, composer → streaming session, Tasks, failed → grant → Retry → Completed all work in light + dark with no console errors; fixed the stub log splitting streamed text per chunk; toast overlapping the drawer footer noted for C14. C06 🟨 | Owner: OK to push → CI → try Home + Tasks |
| 2026-11-30 | C04 | Badge + textarea fixes green in CI ([run 46423429912](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46423429912); gallery baselines unchanged). Owner approved. C04 ✅; `c04-app-shell` fast-forward merged into `main` and pushed. | C05 / C06 / C07 / C10 / C13 when the owner says |
| 2026-11-30 | C04 | Owner review: textarea had pill corners. Root cause: `cn`/tailwind-merge did not know the named radius/shadow tokens, so radius overrides lost. Fixed in `packages/ui` (extendTailwindMerge + Textarea `rounded-in`), tests added. 159 unit + 20 guardrails pass locally. Gallery baselines may need a refresh. Still 🔁 | CI; refresh baselines if they differ; owner re-check |
| 2026-11-30 | C04 | Collapse toggle green in CI (49 E2E + 3 visual). Owner review: Inbox badge clipped in rail mode (and a stray horizontal scrollbar). Badge now sits inside the icon; nav never scrolls sideways; F01 guards it. Still 🔁 | Owner: re-check, approve, merge |
| 2026-11-30 | C04 | Owner review: asked for a sidebar collapse option. Added a top-bar toggle + Ctrl/⌘+B, remembered across restarts (editor pages still start collapsed; the toggle expands them for that visit). Unit + E2E tests added; 157 unit + 20 guardrails pass locally. Still 🔁 | Owner: re-check, approve, merge |
| 2026-11-30 | C04 | Owner OK'd the push. First CI run failed: axe on the shell (switcher accessible name ≠ visible text, `aria-haspopup` on a span around the bell, status-bar green text contrast) and unknown paths rendered Not found outside the shell. Fixed all four (+ catch-all `routes/_app/$.tsx`, unit test). Second run green: 48 E2E + 3 visual ([run 46420379220](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46420379220)). C04 🔁 | Owner: try the shell, approve, merge |
| 2026-11-30 | C04 | Built the app shell on `c04-app-shell`: shell layout route + all page routes (placeholders), sidebar (switcher, New task, groups, live Inbox badge, plan card, rail on Session/Workflow editor), top bar (back/forward, breadcrumb, runtime pill, Stop all + confirm, notification centre, profile menu), status bar, Ctrl K palette, Ctrl+Shift+. Stop all, settings frame + Appearance (theme now also saved via OrqivoClient), error/not-found/skeleton states; ui gained Skeleton, Popover, DropdownMenu. Extras: minimal New task dialog, Ctrl+N. 153 unit tests + 20 guardrails pass locally; lint/format/typecheck/build clean. E2E F01/F03/F02-Appearance written, not run (CI only, not pushed). F00 + one guardrail updated for the new layout. C04 🟨 | Owner: OK to push → CI → review |
| 2026-11-30 | C03 | Owner approved and asked to merge. C03 ✅; `c03-mock-backend` fast-forward merged into `main` and pushed. Phase 0 complete. | C04 when the owner says |
| 2026-11-30 | C03 | Built the mock backend on `c03-mock-backend`: shared zod schemas + `OrqivoClient`, `MockClient` (seed from wireframes, latency, localStorage, reset), virtual clock + generator scenarios S1–S7, React hooks with live events + optimistic updates, dev panel (Ctrl+Shift+D, dev builds only), `/dev/mock` playground, URL scenario hooks. 116 unit tests; CI green incl. new mock smoke E2E. C03 🔁 | Owner: try `/dev/mock`, merge. Then C04 |
| 2026-11-30 | C02 | Owner approved and asked to merge (not to start C03 yet). C02 ✅; `c02-design-system` fast-forward merged into `main` and pushed. | C03 when the owner says |
| 2026-11-30 | C02 | Owner asked for a Playwriter pass on `/dev/ui` (their Brave, no fresh browser): 38/38 theme + component checks pass, no console errors. Fixed: token table now exact in Brave (no canvas), Segmented hugs its options; gallery baselines refreshed in CI. Still 🔁 | Owner: confirm `#696762`, merge. Then C03 |
| 2026-11-30 | C02 | Built the design system on `c02-design-system`: tokens (Phoenix + Classic, `light-dark`), theme engine + panel, local fonts, Tailwind 4 preset, the full component list, chart kit with rule checks, `/dev/ui` gallery. 65 ui tests; F02 E2E + axe (3 themes) and 3 gallery baselines pass in CI. Fixed in-session: axe `aria-valid-attr-value` on ViewTabs, theme-panel overflow. Changed Phoenix light muted text `#6a6863 → #696762` (was 4.498:1, fails AA; docs updated too); added `*-ink` text tokens. recharts pinned 3.11.2 (pnpm release-age policy). C02 🔁 | Owner: review `/dev/ui`, confirm the color change, merge. Then C03 |
| 2026-11-30 | C01 | Owner ran `pnpm dev:electron`: the Orqivo window opens with the placeholder (dark mode, following the system). C01 ✅. `c01-monorepo-scaffold` fast-forward merged into `main` and pushed. | C02 ∥ C03 |
| 2026-11-30 | C01 | Scaffold built on `c01-monorepo-scaffold`: pnpm 11 + Turborepo, strict TS 6.0.3 (not 7: typescript-eslint peer), ESLint 10, Prettier, packages ui/shared/mock, apps/desktop on electron-vite (sandboxed CJS preload), renderer on :5173 (React 19, Tailwind 4, shadcn radix-nova, TanStack Router + Query), Vitest + RTL, Playwright + axe F00, repo guardrail tests, CI. Lint/format/typecheck/test/build pass locally; CI green incl. F00 (3/3). Owner chose E2E in CI only. A crew/agy delegation was started, then dropped at the owner's request; its branches and the unpushed `crew: init` commit on `main` were removed. A stale-page save had reset DECISIONS.md to 18/39; restored to the committed 35/39. C01 🔁 | Owner: `pnpm dev:electron`, merge, then C02 ∥ C03 |
| 2026-11-29 | C00 | Owner confirmed the 17 remaining non-monetization decisions, all as recommended: tech stack (Electron, React+TS+Tailwind+shadcn, React Flow, pnpm+Turborepo, SQLite+Drizzle, Supabase), theme (Phoenix, neon green, follow system, parts from style), sidebar header, approval center, Win+macOS, tray app. Frontend stack table confirmed with TanStack Router. DECISIONS.md regenerated at 35/39 with the page’s own export function. Branch fast-forward merged into `main` and pushed. C00 ✅ | C01 |
| 2026-11-29 | C00 | Owner exported DECISIONS.md: 18/39 confirmed, no notes, scope unchanged. Onboarding = Template-first and Agents = Dense table differ from the defaults, so C05 and C07 were updated. | Finish C00 |
| 2026-11-29 | planning | Created the frontend-first roadmap, chunk specs C00–C36 + O1–O3, testing plan and session prompts. Architecture v0.4 (Phoenix theme in neon green) done. All committed and pushed on `docs/design-refs-monitoring-themes`. | Merge to main, then C00 |
