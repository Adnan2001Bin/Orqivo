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
- [ ] Types + zod schemas
- [ ] OrqivoClient interface
- [ ] Seed data from wireframes
- [ ] MockClient with persistence + reset
- [ ] Scenario engine + virtual clock
- [ ] Scenarios S1–S7
- [ ] Dev panel
- [ ] React provider + hooks
- [ ] Contract + scenario tests

## Done when
- [ ] Every mock response validates against its zod schema (contract test over all queries).
- [ ] Scenario unit tests on the virtual clock for S1, S3, S5 (approve and deny branches for S1).
- [ ] Dev panel runs S1 end to end on a test page; Reset restores seed data.

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
