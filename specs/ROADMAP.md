# Orqivo · Build roadmap

The engineering order for building Orqivo. Product phases, pricing and scope live in `docs/ARCHITECTURE.html` (Roadmap & scope board). Live progress is in [STATUS.md](STATUS.md).

## Principles

1. **Frontend first, on mock data.** Phase 1 builds the real desktop UI, clickable end to end, on a mock backend with simulated behaviour, so the owner can try every feature before any backend exists.
2. **No throwaway UI.** Screens only talk to `OrqivoClient` (`packages/shared`). It is `MockClient` now and the Electron IPC bridge to the Local Core later (Phase 2), so the swap doesn’t mean rewriting screens.
3. **Tests define done.** Every chunk lists the tests that prove it works (unit, E2E flows, visual, a11y). A chunk is ✅ only when they pass in CI. See [TESTING.md](TESTING.md).
4. **One design system.** Phoenix theme (neon green), light + dark, switchable (style + per-part overrides), from `packages/ui` tokens, matching the Theme studio.
5. **Non-negotiables hold from day one**, even in mocks: API key by default, never Claude.ai credentials, safety features never paywalled (see `CLAUDE.md`).
6. **Small chunks, tracked.** Each chunk is 1–3 sessions with a spec, a Progress list and Handoff notes. IDs never change.

## How the prototype is wired

```mermaid
flowchart LR
  UI["Screens<br/>apps/desktop/src/renderer"] --> H["Hooks<br/>TanStack Query + useEventStream"]
  H --> C{{"OrqivoClient<br/>packages/shared"}}
  C -- "Phase 1" --> M["MockClient + scenario engine<br/>packages/mock"]
  C -- "Phase 2" --> I["IPC bridge (preload)"] --> L["Local Core<br/>runtime · policy · db · workspaces"]
```

## Frontend stack (confirmed in C00, 2026-11-29)

Every row was confirmed by the owner in C00. Change it only through an owner decision (see “Changing the plan” in [README.md](README.md)).

| Area | Choice | Notes |
|---|---|---|
| Monorepo | pnpm workspaces + Turborepo | decision `repo_tool` |
| Desktop shell | Electron + electron-vite | the renderer also runs in a plain browser during Phase 1 |
| UI | React + TypeScript (strict) + Vite | decision `ui_stack` |
| Styling | Tailwind CSS + shadcn/ui (Radix) | restyled with Orqivo tokens |
| Server state | TanStack Query | over `OrqivoClient` |
| UI state | Zustand | small, local stores only |
| Routing | TanStack Router | typed routes + search params; hash or memory history in Electron (no file:// paths) |
| Forms + validation | react-hook-form + zod | schemas shared from `packages/shared` |
| Workflow canvas | React Flow (`@xyflow/react`) | decision `wf_lib` |
| Charts | Recharts | wrapped by the `packages/ui` chart kit |
| Icons · palette · toasts | lucide-react · cmdk · sonner | |
| Terminal / diff | mock text + light diff in Phase 1 | xterm.js and Monaco diff arrive with the real core |
| Unit / component tests | Vitest + React Testing Library + user-event | |
| E2E / visual / a11y | Playwright + `@axe-core/playwright` + screenshots | Electron E2E from C16 |

Pin exact versions at scaffold time and check each tool’s current docs before using its APIs.

## Phases

### Phase 0 · Setup

**Goal:** Lock decisions, scaffold the monorepo, build the design system and the mock backend the whole UI runs on.
**Exit:** Monorepo + CI green, design system gallery done, mock client + scenarios working.

| ID | Chunk | Depends on | Who | Est. |
|---|---|---|---|---|
| C00 | [Lock decisions & export DECISIONS.md](phase-0-setup/C00-lock-decisions.md) | — | Owner (Claude helps) | 1 session |
| C01 | [Monorepo scaffold (frontend-first) + test tooling + CI](phase-0-setup/C01-monorepo-scaffold.md) | C00 | Claude | 1–2 sessions |
| C02 | [Design system & theme engine (`packages/ui`)](phase-0-setup/C02-design-system.md) | C01 | Claude | 2–3 sessions |
| C03 | [Mock backend, client contract & scenario engine](phase-0-setup/C03-mock-backend.md) | C01 | Claude | 2 sessions |

### Phase 1 · Frontend prototype (mock data)

**Goal:** The real desktop UI, clickable end to end, on mock data with simulated behaviour, so the owner can try every feature before any backend exists.
**Exit:** Milestone M1: every screen works on mock data, E2E flows F01–F21 pass, owner has walked through the feature tour and left notes.

| ID | Chunk | Depends on | Who | Est. |
|---|---|---|---|---|
| C04 | [App shell, navigation, command palette & settings frame](phase-1-frontend/C04-app-shell.md) | C02, C03 | Claude | 2 sessions |
| C05 | [Onboarding (template-first) & first-run empty states](phase-1-frontend/C05-onboarding.md) | C04 | Claude | 1 session |
| C06 | [Home (control center) & Tasks](phase-1-frontend/C06-home-tasks.md) | C04 | Claude | 2 sessions |
| C07 | [Agents (dense table) & agent builder](phase-1-frontend/C07-agents-builder.md) | C04 | Claude | 2 sessions |
| C08 | [Agent session (the core experience)](phase-1-frontend/C08-agent-session.md) | C06, C07 | Claude | 3 sessions |
| C09 | [Inbox, approvals & notifications](phase-1-frontend/C09-inbox-approvals.md) | C08 | Claude | 1–2 sessions |
| C10 | [Workspaces & memory](phase-1-frontend/C10-workspaces-memory.md) | C04 | Claude | 2 sessions |
| C11 | [Integrations & marketplace](phase-1-frontend/C11-integrations-marketplace.md) | C07 | Claude | 2 sessions |
| C12 | [Workflows (builder + runs on the mock engine)](phase-1-frontend/C12-workflows-ui.md) | C08, C09 | Claude | 3 sessions |
| C13 | [Monitoring dashboard & settings pages](phase-1-frontend/C13-monitoring-settings.md) | C04 | Claude | 2 sessions |
| C14 | [Prototype polish, feature tour & owner review (M1)](phase-1-frontend/C14-prototype-review.md) | C05, C06, C07, C08, C09, C10, C11, C12, C13 | Claude + Owner | 2 sessions |

### Phase 2 · Local Core (make it real)

**Goal:** Electron + IPC + SQLite + Claude runtime + policy engine, then swap the mock client for the real one screen by screen.
**Exit:** Milestone M2: a real agent runs on a real folder with approvals, from the same UI.

| ID | Chunk | Depends on | Who | Est. |
|---|---|---|---|---|
| C15 | [Spike: Agent SDK runtime + permission round-trip](phase-2-local-core/C15-spike-agent-sdk.md) | C03 | Claude | 1 session |
| C16 | [Electron shell hardening & typed IPC bridge](phase-2-local-core/C16-electron-ipc.md) | C14, C15 | Claude | 2 sessions |
| C17 | [Local database & event log](phase-2-local-core/C17-local-db.md) | C16 | Claude | 1–2 sessions |
| C18 | [Claude connection (mode A) & runtime manager](phase-2-local-core/C18-claude-connection.md) | C16 | Claude | 1–2 sessions |
| C19 | [Sessions: RuntimeAdapter, Agent SDK adapter, orchestrator, context composer](phase-2-local-core/C19-sessions-runtime.md) | C17, C18 | Claude | 3 sessions |
| C20 | [Policy engine, approvals, audit & Stop all (real)](phase-2-local-core/C20-policy-approvals.md) | C19 | Claude | 2–3 sessions |
| C21 | [Workspace service: folders, access, git checkpoints, diffs](phase-2-local-core/C21-workspace-service.md) | C17 | Claude | 2 sessions |
| C22 | [Memory service, template installer & MCP hub](phase-2-local-core/C22-memory-templates-mcp.md) | C19, C20 | Claude | 3 sessions |
| C23 | [Wire the prototype to the real core (M2)](phase-2-local-core/C23-wire-real-core.md) | C20, C21, C22 | Claude | 2 sessions |

### Phase 3 · Free beta launch

**Goal:** Accounts, entitlements (free_beta), installers, auto-update, website, beta QA.
**Exit:** Milestone M3: signed Windows + macOS builds in founding users’ hands.

| ID | Chunk | Depends on | Who | Est. |
|---|---|---|---|---|
| C24 | [Accounts, entitlements & thin cloud (Supabase)](phase-3-beta/C24-accounts-entitlements.md) | C23 | Claude | 2 sessions |
| C25 | [Packaging, signing & auto-update](phase-3-beta/C25-packaging-release.md) | C23 | Claude + Owner | 2 sessions |
| C26 | [Website (Next.js)](phase-3-beta/C26-website.md) | C02 | Claude | 1–2 sessions |
| C27 | [Beta readiness & launch (M3)](phase-3-beta/C27-beta-readiness.md) | C24, C25, C26 | Claude + Owner | 1–2 sessions |

### Phase 4 · Free v1.x

**Goal:** Real workflow engine, more integrations, monitoring on real metrics, session extras, community templates.
**Exit:** Milestone M4: v1 feature set from the scope board shipped.

| ID | Chunk | Depends on | Who | Est. |
|---|---|---|---|---|
| C28 | [Workflow engine + scheduler (real)](phase-4-v1/C28-workflow-engine.md) | C23 | Claude | 3 sessions |
| C29 | [Integrations v1](phase-4-v1/C29-integrations-v1.md) | C22 | Claude | 3 sessions |
| C30 | [Monitoring on real metrics + session extras](phase-4-v1/C30-monitoring-session-extras.md) | C23 | Claude | 3 sessions |
| C31 | [Community templates & web account](phase-4-v1/C31-community-web-account.md) | C24 | Claude | 2 sessions |
| C32 | [Mode C: own Claude Code sign-in (gated)](phase-4-v1/C32-mode-c-claude-code.md) | C19, O1 | Claude | 2 sessions |

### Phase 5 · Paid plans

**Goal:** Billing and the paid feature set, switched on through can(feature).
**Exit:** Milestone M5: Free / Pro / Team live; free stays free.

| ID | Chunk | Depends on | Who | Est. |
|---|---|---|---|---|
| C33 | [Billing & plans (Paddle)](phase-5-paid/C33-billing.md) | C24 | Claude + Owner | 2 sessions |
| C34 | [Paid features](phase-5-paid/C34-paid-features.md) | C33, C28 | Claude | 3 sessions |
| C35 | [Cloud runners & run targets](phase-5-paid/C35-cloud-runners.md) | C33 | Claude | 3 sessions |
| C36 | [Sync, Team plan & mobile remote](phase-5-paid/C36-sync-team-mobile.md) | C33 | Claude | 4+ sessions |

### Owner tasks (parallel)

| ID | Task | Blocks |
|---|---|---|
| O1 | [Legal & Anthropic: Commercial Terms, mode C question](owner/O1-legal-anthropic.md) | C32 (and any “use your Claude plan” marketing) |
| O2 | [Product name, domain & trademark check](owner/O2-name-domain.md) | C26 launch |
| O3 | [10 user interviews](owner/O3-user-interviews.md) | informs C14 review and Phase 2 priorities |

## Dependencies (Phase 0–1)

```mermaid
flowchart LR
  C00 --> C01
  C01 --> C02
  C01 --> C03
  C02 --> C04
  C03 --> C04
  C04 --> C05
  C04 --> C06
  C04 --> C07
  C06 --> C08
  C07 --> C08
  C08 --> C09
  C04 --> C10
  C07 --> C11
  C08 --> C12
  C09 --> C12
  C04 --> C13
  C05 --> C14
  C06 --> C14
  C07 --> C14
  C08 --> C14
  C09 --> C14
  C10 --> C14
  C11 --> C14
  C12 --> C14
  C13 --> C14
```

Parallel work: **C02 ∥ C03**; after C04, **C05, C06, C07, C10, C13** can run side by side; **C26** (website) any time after C02; owner tasks any time.

## Milestones

| Milestone | Reached at | Means |
|---|---|---|
| M1 · Clickable prototype | C14 | Every screen works on mock data; owner has explored it with the feature tour |
| M2 · Real core | C23 | A real agent works on a real folder with approvals, from the same UI |
| M3 · Free beta | C27 | Signed installers with founding users |
| M4 · Free v1.x | C32 | v1 scope board shipped |
| M5 · Paid | C36 | Free / Pro / Team live |

## Relation to the architecture page phases

The architecture page groups features by **release** (Phase 0 validate · Phase 1 MVP free beta · Phase 2 Free v1.x · Phase 3 paid). This roadmap is the **build order**. It front-loads the UI for every feature (including v1 screens like workflows and monitoring) on mock data, then makes features real in release order.
