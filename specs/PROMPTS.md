# Session prompts

Paste one of these into a **new Claude Code session opened in this repo**. `CLAUDE.md` loads automatically. These prompts point Claude at the tracker (`specs/STATUS.md`) and the right spec, so it knows what’s done and what’s next.

- Not sure what’s next? Use **Resume**.
- Starting a specific chunk? Use its prompt below.
- Ending a session? Use **Wrap up**.

## Resume

```text
Read specs/STATUS.md and tell me in five lines: what's done, what's in progress, what's next, any blockers, and the last session-log entry. Then open the spec of the in-progress chunk (or the next one), check its dependencies, and continue from its Progress list and Handoff notes. Follow the session protocol in specs/README.md and keep STATUS.md updated.
```

## Status check (no work)

```text
Read specs/STATUS.md and specs/TESTING.md. Summarise progress per phase, which E2E flows pass, blockers, and the next three chunks. Don't change anything.
```

## Wrap up

```text
Wrap up this session: tick finished items in the chunk's Progress list, add a dated Handoff note (what changed, decisions, gotchas, exact next step), update specs/STATUS.md (row status + date, Snapshot, Test summary, Session log line) and specs/TESTING.md if flows changed. Run the tests once more and report results honestly. Commit with "<chunk id>: <summary>" and ask me before pushing.
```

## Change the plan

```text
I want to change the plan: <describe>. Read specs/ROADMAP.md and specs/STATUS.md, propose the change (new or edited chunks, dependencies, tests), and wait for my OK. Then update ROADMAP.md, STATUS.md and the affected specs. Never renumber existing chunk IDs; add new ones (e.g. C12a or the next free number).
```

## Per chunk

### Phase 0 · Setup

#### C00

**Lock decisions & export DECISIONS.md**

```text
Chunk C00 · Lock decisions (owner session; no code).
Spec: specs/phase-0-setup/C00-lock-decisions.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/assets/data.js (decisions) and the "Frontend stack" table in specs/ROADMAP.md.
2. Mark C00 🟨 in STATUS.md.
3. Walk me through the decisions one group at a time (Tech stack → UI & UX → Theme → Product & connection). For each: current recommendation, one-line trade-off, then ask me to confirm or change. Then do the same for the Frontend stack table.
4. Record my answers in the spec's Handoff notes and update the Frontend stack table in specs/ROADMAP.md.
5. Remind me to click "💾 Save for Claude" in docs/ARCHITECTURE.html and save over docs/decisions/DECISIONS.md. Then tick Progress, update STATUS.md (row, Snapshot, Session log) and commit "C00: decisions locked". Ask before pushing.
```

#### C01

**Monorepo scaffold (frontend-first) + test tooling + CI**

```text
Start chunk C01 · Monorepo scaffold (frontend-first) + test tooling + CI.
Spec: specs/phase-0-setup/C01-monorepo-scaffold.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C00 is ✅ in STATUS.md. If not, stop and tell me.
3. Mark C01 🟨 In progress, then work through the Progress list. Focus: Scaffold only, no product screens yet. Verify every tool’s current setup docs before configuring it.
4. "Done when" defines done. Write and run the tests (F00; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C01: <summary>". Ask me before pushing.
```

#### C02

**Design system & theme engine (`packages/ui`)**

```text
Start chunk C02 · Design system & theme engine (`packages/ui`).
Spec: specs/phase-0-setup/C02-design-system.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C01 is ✅ in STATUS.md. If not, stop and tell me.
3. Mark C02 🟨 In progress, then work through the Progress list. Focus: Port the tokens exactly from docs/assets/architecture.css and keep the style/override layering.
4. "Done when" defines done. Write and run the tests (F02 (part), F20 (gallery baselines); see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C02: <summary>". Ask me before pushing.
```

#### C03

**Mock backend, client contract & scenario engine**

```text
Start chunk C03 · Mock backend, client contract & scenario engine.
Spec: specs/phase-0-setup/C03-mock-backend.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C01 is ✅ in STATUS.md. If not, stop and tell me.
3. Mark C03 🟨 In progress, then work through the Progress list. Focus: Design OrqivoClient as the long-term contract (the real Local Core implements it in Phase 2); keep the mock behind it.
4. "Done when" defines done. Write and run the tests (unit: contract, unit: scenarios; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C03: <summary>". Ask me before pushing.
```

### Phase 1 · Frontend prototype (mock data)

#### C04

**App shell, navigation, command palette & settings frame**

```text
Start chunk C04 · App shell, navigation, command palette & settings frame.
Spec: specs/phase-1-frontend/C04-app-shell.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C02, C03 are ✅ in STATUS.md. If not, stop and tell me.
3. Mark C04 🟨 In progress, then work through the Progress list. Focus: Match wf-shell and the Theme studio; every route must exist (placeholder is fine).
4. "Done when" defines done. Write and run the tests (F01, F02, F03 (part); see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C04: <summary>". Ask me before pushing.
```

#### C05

**Onboarding (template-first) & first-run empty states**

```text
Start chunk C05 · Onboarding (template-first) & first-run empty states.
Spec: specs/phase-1-frontend/C05-onboarding.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C04 is ✅ in STATUS.md. If not, stop and tell me.
3. Mark C05 🟨 In progress, then work through the Progress list. Focus: Respect the connection non-negotiables in CLAUDE.md in every word of the UI.
4. "Done when" defines done. Write and run the tests (F04; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C05: <summary>". Ask me before pushing.
```

#### C06

**Home (control center) & Tasks**

```text
Start chunk C06 · Home (control center) & Tasks.
Spec: specs/phase-1-frontend/C06-home-tasks.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C04 is ✅ in STATUS.md. If not, stop and tell me.
3. Mark C06 🟨 In progress, then work through the Progress list. Focus: Everything live comes from useEventStream; no hard-coded timers in components.
4. "Done when" defines done. Write and run the tests (F05 (part), F06; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C06: <summary>". Ask me before pushing.
```

#### C07

**Agents (dense table) & agent builder**

```text
Start chunk C07 · Agents (dense table) & agent builder.
Spec: specs/phase-1-frontend/C07-agents-builder.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C04 is ✅ in STATUS.md. If not, stop and tell me.
3. Mark C07 🟨 In progress, then work through the Progress list. Focus: Make permission levels and folder access obvious; they are the trust story.
4. "Done when" defines done. Write and run the tests (F07; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C07: <summary>". Ask me before pushing.
```

#### C08

**Agent session (the core experience)**

```text
Start chunk C08 · Agent session (the core experience).
Spec: specs/phase-1-frontend/C08-agent-session.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C06, C07 are ✅ in STATUS.md. If not, stop and tell me.
3. Mark C08 🟨 In progress, then work through the Progress list. Focus: Drive everything from scenario S1/S4 events; this screen sets the quality bar for the app.
4. "Done when" defines done. Write and run the tests (F08, F09, F10, F05 (session part); see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C08: <summary>". Ask me before pushing.
```

#### C09

**Inbox, approvals & notifications**

```text
Start chunk C09 · Inbox, approvals & notifications.
Spec: specs/phase-1-frontend/C09-inbox-approvals.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C08 is ✅ in STATUS.md. If not, stop and tell me.
3. Mark C09 🟨 In progress, then work through the Progress list. Focus: Keyboard-first triage; every decision must flow back into the session stream.
4. "Done when" defines done. Write and run the tests (F11, F12; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C09: <summary>". Ask me before pushing.
```

#### C10

**Workspaces & memory**

```text
Start chunk C10 · Workspaces & memory.
Spec: specs/phase-1-frontend/C10-workspaces-memory.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C04 is ✅ in STATUS.md. If not, stop and tell me.
3. Mark C10 🟨 In progress, then work through the Progress list. Focus: Folder access edits must be reflected everywhere access is shown.
4. "Done when" defines done. Write and run the tests (F13, F14; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C10: <summary>". Ask me before pushing.
```

#### C11

**Integrations & marketplace**

```text
Start chunk C11 · Integrations & marketplace.
Spec: specs/phase-1-frontend/C11-integrations-marketplace.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C07 is ✅ in STATUS.md. If not, stop and tell me.
3. Mark C11 🟨 In progress, then work through the Progress list. Focus: Always show permissions/tools before anything is installed or connected.
4. "Done when" defines done. Write and run the tests (F15, F16; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C11: <summary>". Ask me before pushing.
```

#### C12

**Workflows (builder + runs on the mock engine)**

```text
Start chunk C12 · Workflows (builder + runs on the mock engine).
Spec: specs/phase-1-frontend/C12-workflows-ui.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C08, C09 are ✅ in STATUS.md. If not, stop and tell me.
3. Mark C12 🟨 In progress, then work through the Progress list. Focus: Follow the run state machine from the architecture page exactly.
4. "Done when" defines done. Write and run the tests (F17, unit: graph validation; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C12: <summary>". Ask me before pushing.
```

#### C13

**Monitoring dashboard & settings pages**

```text
Start chunk C13 · Monitoring dashboard & settings pages.
Spec: specs/phase-1-frontend/C13-monitoring-settings.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C04 is ✅ in STATUS.md. If not, stop and tell me.
3. Mark C13 🟨 In progress, then work through the Progress list. Focus: Charts must follow the chart rules (accent for amounts; status colors with icons; never mixed).
4. "Done when" defines done. Write and run the tests (F18, F19; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C13: <summary>". Ask me before pushing.
```

#### C14

**Prototype polish, feature tour & owner review (M1)**

```text
Start chunk C14 · Prototype polish, feature tour & owner review (M1).
Spec: specs/phase-1-frontend/C14-prototype-review.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C05, C06, C07, C08, C09, C10, C11, C12, C13 are ✅ in STATUS.md. If not, stop and tell me.
3. Mark C14 🟨 In progress, then work through the Progress list. Focus: Polish and explain; no new features unless the owner asks.
4. "Done when" defines done. Write and run the tests (F20, F21, all; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C14: <summary>". Ask me before pushing.
```

### Phase 2 · Local Core (make it real)

#### C15

**Spike: Agent SDK runtime + permission round-trip**

```text
Start chunk C15 · Spike: Agent SDK runtime + permission round-trip.
Spec: specs/phase-2-local-core/C15-spike-agent-sdk.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C03 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C15 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C15: <summary>". Ask me before pushing.
```

#### C16

**Electron shell hardening & typed IPC bridge**

```text
Start chunk C16 · Electron shell hardening & typed IPC bridge.
Spec: specs/phase-2-local-core/C16-electron-ipc.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C14, C15 are ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C16 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C16: <summary>". Ask me before pushing.
```

#### C17

**Local database & event log**

```text
Start chunk C17 · Local database & event log.
Spec: specs/phase-2-local-core/C17-local-db.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C16 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C17 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C17: <summary>". Ask me before pushing.
```

#### C18

**Claude connection (mode A) & runtime manager**

```text
Start chunk C18 · Claude connection (mode A) & runtime manager.
Spec: specs/phase-2-local-core/C18-claude-connection.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C16 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C18 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C18: <summary>". Ask me before pushing.
```

#### C19

**Sessions: RuntimeAdapter, Agent SDK adapter, orchestrator, context composer**

```text
Start chunk C19 · Sessions: RuntimeAdapter, Agent SDK adapter, orchestrator, context composer.
Spec: specs/phase-2-local-core/C19-sessions-runtime.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C17, C18 are ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C19 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C19: <summary>". Ask me before pushing.
```

#### C20

**Policy engine, approvals, audit & Stop all (real)**

```text
Start chunk C20 · Policy engine, approvals, audit & Stop all (real).
Spec: specs/phase-2-local-core/C20-policy-approvals.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C19 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C20 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C20: <summary>". Ask me before pushing.
```

#### C21

**Workspace service: folders, access, git checkpoints, diffs**

```text
Start chunk C21 · Workspace service: folders, access, git checkpoints, diffs.
Spec: specs/phase-2-local-core/C21-workspace-service.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C17 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C21 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C21: <summary>". Ask me before pushing.
```

#### C22

**Memory service, template installer & MCP hub**

```text
Start chunk C22 · Memory service, template installer & MCP hub.
Spec: specs/phase-2-local-core/C22-memory-templates-mcp.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C19, C20 are ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C22 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C22: <summary>". Ask me before pushing.
```

#### C23

**Wire the prototype to the real core (M2)**

```text
Start chunk C23 · Wire the prototype to the real core (M2).
Spec: specs/phase-2-local-core/C23-wire-real-core.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C20, C21, C22 are ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C23 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C23: <summary>". Ask me before pushing.
```

### Phase 3 · Free beta launch

#### C24

**Accounts, entitlements & thin cloud (Supabase)**

```text
Start chunk C24 · Accounts, entitlements & thin cloud (Supabase).
Spec: specs/phase-3-beta/C24-accounts-entitlements.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C23 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C24 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C24: <summary>". Ask me before pushing.
```

#### C25

**Packaging, signing & auto-update**

```text
Start chunk C25 · Packaging, signing & auto-update.
Spec: specs/phase-3-beta/C25-packaging-release.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C23 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C25 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C25: <summary>". Ask me before pushing.
```

#### C26

**Website (Next.js)**

```text
Start chunk C26 · Website (Next.js).
Spec: specs/phase-3-beta/C26-website.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C02 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C26 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C26: <summary>". Ask me before pushing.
```

#### C27

**Beta readiness & launch (M3)**

```text
Start chunk C27 · Beta readiness & launch (M3).
Spec: specs/phase-3-beta/C27-beta-readiness.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C24, C25, C26 are ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C27 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C27: <summary>". Ask me before pushing.
```

### Phase 4 · Free v1.x

#### C28

**Workflow engine + scheduler (real)**

```text
Start chunk C28 · Workflow engine + scheduler (real).
Spec: specs/phase-4-v1/C28-workflow-engine.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C23 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C28 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C28: <summary>". Ask me before pushing.
```

#### C29

**Integrations v1**

```text
Start chunk C29 · Integrations v1.
Spec: specs/phase-4-v1/C29-integrations-v1.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C22 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C29 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C29: <summary>". Ask me before pushing.
```

#### C30

**Monitoring on real metrics + session extras**

```text
Start chunk C30 · Monitoring on real metrics + session extras.
Spec: specs/phase-4-v1/C30-monitoring-session-extras.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C23 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C30 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C30: <summary>". Ask me before pushing.
```

#### C31

**Community templates & web account**

```text
Start chunk C31 · Community templates & web account.
Spec: specs/phase-4-v1/C31-community-web-account.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C24 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C31 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C31: <summary>". Ask me before pushing.
```

#### C32

**Mode C: own Claude Code sign-in (gated)**

```text
Start chunk C32 · Mode C: own Claude Code sign-in (gated).
Spec: specs/phase-4-v1/C32-mode-c-claude-code.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C19, O1 are ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C32 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C32: <summary>". Ask me before pushing.
```

### Phase 5 · Paid plans

#### C33

**Billing & plans (Paddle)**

```text
Start chunk C33 · Billing & plans (Paddle).
Spec: specs/phase-5-paid/C33-billing.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C24 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C33 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C33: <summary>". Ask me before pushing.
```

#### C34

**Paid features**

```text
Start chunk C34 · Paid features.
Spec: specs/phase-5-paid/C34-paid-features.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C33, C28 are ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C34 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C34: <summary>". Ask me before pushing.
```

#### C35

**Cloud runners & run targets**

```text
Start chunk C35 · Cloud runners & run targets.
Spec: specs/phase-5-paid/C35-cloud-runners.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C33 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C35 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C35: <summary>". Ask me before pushing.
```

#### C36

**Sync, Team plan & mobile remote**

```text
Start chunk C36 · Sync, Team plan & mobile remote.
Spec: specs/phase-5-paid/C36-sync-team-mobile.md. Follow the session protocol in specs/README.md.

1. Read specs/STATUS.md, the spec, docs/decisions/DECISIONS.md and everything under "Read first" in the spec.
2. Check that C33 is ✅ in STATUS.md. If not, stop and tell me.
2b. This spec is an outline. First expand it (scope, Progress list, Done when, tests) and show me the plan before building.
3. Mark C36 🟨 In progress, then work through the Progress list.
4. "Done when" defines done. Write and run the tests (the tests you define in the spec; see specs/TESTING.md). Don't mark ✅ until they pass.
5. Before we stop: tick Progress, add a dated Handoff note in the spec, update STATUS.md (row, Snapshot, Test summary, Session log) and commit "C36: <summary>". Ask me before pushing.
```

### Owner tasks

#### O1

**Legal & Anthropic: Commercial Terms, mode C question**

```text
Help me with O1 (specs/owner/O1-legal-anthropic.md). Read the spec and the "Claude connection" section of docs/ARCHITECTURE.html. Then (1) draft a short, clear email to Anthropic asking whether a desktop app may drive a user's own, unmodified Claude Code sign-in (mode C), and what approval would require; (2) list what I should check when accepting the Commercial Terms. Don't send anything or contact any service. Save the draft into the spec's Notes, update STATUS.md and the Session log.
```

#### O2

**Product name, domain & trademark check**

```text
Help me with O2 (specs/owner/O2-name-domain.md). Give me a checklist for a trademark and domain check for "Orqivo" (what to search, where, what counts as a conflict). Don't contact any service or register anything. Save the checklist in the spec, update STATUS.md and the Session log.
```

#### O3

**10 user interviews**

```text
Help me with O3 (specs/owner/O3-user-interviews.md). Write a 30-minute interview script and a one-page notes template to learn who the first user is, what they would hand to agents, and what would make them trust an agent with their files. Save it as specs/owner/O3-interview-kit.md, link it from the spec, update STATUS.md and the Session log.
```
