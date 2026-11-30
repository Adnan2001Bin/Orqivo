# C03 · Mock backend, client contract & scenario engine

| | |
|---|---|
| Phase | Phase 0 · Setup |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C01](../phase-0-setup/C01-monorepo-scaffold.md) |
| Tests | unit: contract, unit: scenarios ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C03](../PROMPTS.md#c03) |

## Goal
A fake but realistic backend so every screen has live-feeling data, behind the same interface the real Local Core will implement later.

## Why
Frontend-first only pays off if the UI never talks to mocks directly. It talks to `OrqivoClient`, which is mock now and IPC later, so no screen gets rewritten.

## Read first
- `docs/ARCHITECTURE.html`: Desktop app internals (§4), Runtime flow (§6, normalized events), Permissions (§7), Workflow engine (§8), Data model (§11), Free→paid (§12)
- `docs/assets/wireframes.js`: sample data (AGENTS, WS, TROWS, APPROVALS, INTEG, CAT)

## Scope
- `packages/shared`: domain types + zod schemas: Workspace, WorkspaceFolder (none/read/write), Agent (role, permission level, tools, assignments), Task (trigger manual/workflow/schedule; status), TaskEvent (normalized: `message.delta`, `tool.use`, `tool.result`, `permission.request`, `question`, `file.changed`, `usage`, `result`, `error`), Approval (risk, policy reason, diff, expiry), Rule (always-allow), Workflow + WorkflowRun (node states), Memory (scope, pinned, suggestion), Integration (auth type, status, tools/triggers, used by), Template (manifest), Settings (theme, connection, limits, security), Entitlements (plan `free_beta`, cohort, limits, usage counters), Metrics.
- `OrqivoClient` interface: queries (list/get), commands (createTask, sendMessage, answerQuestion, decideApproval, cancelTask, retryTask, stopAll, saveAgent, deleteAgent, setFolderAccess, saveMemory, installTemplate, connectIntegration, saveWorkflow, runWorkflow, saveSettings…), `subscribe(listener)` for events. The preload bridge will expose exactly this in C16.
- `packages/mock`: `MockClient` implementing it; seed data mirroring the wireframes (6 agents, 5 workspaces, tasks T-135…T-142, approvals, integration catalog, templates, memories, “Blog post pipeline” workflow, 7 days of metrics); localStorage persistence + reset; simulated latency.
- Scenario engine: scripted timelines on a virtual clock (speed 1× / 5× / instant, deterministic seed). Scenarios: **S1** analyze furniture project (stream → tools → question → approval → file change → report), **S2** fix flaky test (succeeds), **S3** File Organizer blocked by policy (fails), **S4** Code Reviewer asks to run `npm test`, **S5** Blog pipeline workflow run (nodes progress, approval node waits), **S6** schedule fires at 09:00, **S7** integration token expires. UI commands drive them (approve → continue, deny → agent adapts, cancel → stop).
- Dev panel (Ctrl+Shift+D; excluded from production builds): run scenarios, set speed, inject events (approval, failure, question), switch runtime pill state (healthy / not signed in / not found), switch plan (free_beta / free / pro) to preview gates, reset data.
- React layer: `ClientProvider`, TanStack Query hooks per resource, `useEventStream`, optimistic updates for commands.

## Out of scope
- Real persistence (C17) and runtime (C19).

## Deliverables
- `packages/shared` types + schemas + `OrqivoClient`
- `packages/mock` client, seed, scenarios, dev panel
- React hooks in the desktop renderer

## Progress
- [x] Types + zod schemas
- [x] OrqivoClient interface
- [x] Seed data from wireframes
- [x] MockClient with persistence + reset
- [x] Scenario engine + virtual clock
- [x] Scenarios S1–S7
- [x] Dev panel
- [x] React provider + hooks
- [x] Contract + scenario tests

## Done when
- [x] Every mock response validates against its zod schema (contract test over all queries).
- [x] Scenario unit tests on the virtual clock for S1, S3, S5 (approve and deny branches for S1).
- [x] Dev panel runs S1 end to end on a test page; Reset restores seed data.

## Handoff notes
### 2026-11-30 · session 1 (branch `c03-mock-backend`, CI green: run 46404745898)

**What landed**
- `packages/shared`: zod schemas for every entity (`schemas/common|work|automation|knowledge|system.ts`), normalized `TaskEvent` union (spec list + `message.user`, `question.answer`, `status`), `OrqivoClient` interface (`client.ts`), `ClientEvent` (`task.event` | `changed{entity}`), `QUERY_SCHEMAS` + `COMMAND_INPUT_SCHEMAS` (for the contract test now, the IPC bridge in C16), `can(feature)` + `PLANS` (`entitlements.ts`; safety features always allowed).
- `packages/mock`: `seed.ts` (6 agents, 5 workspaces, T-132…T-142, approvals A-1…A-4, rule R-1, 11 integrations, 14 templates, 8 memories, Blog post pipeline + PR review workflows, 30 days of history matching the Monitoring wireframe), `clock.ts` (VirtualClock: manual `advanceBy` for tests, real-time 1×/5× in the app), `rng.ts`, `engine.ts` (generator scenarios that yield only wait / ask / approval), `backend.ts` (state, events, approvals with timeouts, rules, audit, notifications, session queue, cancel), `scenarios.ts` (S1–S7, generic task flow, seeded-approval follow-up, injected events, workflow runner = S5), `client.ts` (`MockClient` + `MockControls`).
- Desktop: `src/renderer/src/client/` (`ClientProvider`, `useClient`, `useEventStream`, `useMockControls`, query hooks per resource, mutation hooks with optimistic updates for approvals, cancel, Stop all, delete agent/memory, settings, notifications), `dev/DevPanel.tsx` (Ctrl+Shift+D, lazy-loaded behind `import.meta.env.DEV`, verified absent from the production bundle), `/dev/mock` playground, URL hooks `?scenario=s1&speed=instant&seed=1&reset=1` (dev server only).
- Tests: shared 5, mock 35 (contract over every query, before and after all scenarios; S1 approve/deny/always-allow/timeout/cancel/determinism; S3 + retry after granting folder access; S5 approve/deny/cancel; S2, S4, S6, S7; Stop all; session queue; persistence/reload/reset; dev controls; instant speed), desktop +4 (hooks live updates + optimistic rollback; dev panel runs S1 end to end on `/dev/mock`, Reset restores the seed). E2E: F00 smoke gained a URL-hook test (S3 on `/dev/mock`).

**Decisions**
- Scenarios are generators on a virtual clock: deterministic, cancel = `gen.return()`. “Instant” = scenario waits take 0 time (clock stays 1×); schedules and approval timeouts still need real time or “Skip ahead” in the dev panel.
- Commands run synchronously, then resolve after simulated latency (60–180 ms; 0 in tests). Responses are deep copies.
- Retry replays the task's scenario (S3 re-checks Downloads access; seeded T-138 maps to S3); everything else uses the generic flow (Assisted agents ask before writing, read-only never writes, autonomous writes and logs).
- A reload can't resume a running scenario: those tasks are marked cancelled “Interrupted…”.
- Settings store only a masked API-key hint; Claude credentials are never modelled (non-negotiable).
- Stop all also pauses scheduled workflows when the setting is on (default on).

**Gotchas**
- `packages/mock` needs the DOM lib (it runs in the renderer).
- The dev panel is lazy: tests must `await import('./DevPanel')` before pressing Ctrl+Shift+D.
- Optimistic rollbacks restore snapshots newest-first (overlapping patches).
- ThemeProvider still persists to localStorage; C04 can back it with `settings.theme` via the client.

**Next step**
Owner: optionally try `pnpm dev` → http://localhost:5173/dev/mock, Ctrl+Shift+D → run S1. Then merge `c03-mock-backend` and start C04 (app shell).
