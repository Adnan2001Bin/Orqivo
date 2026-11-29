# C12 · Workflows (builder + runs on the mock engine)

| | |
|---|---|
| Phase | Phase 1 · Frontend prototype (mock data) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 3 sessions |
| Depends on | [C08](../phase-1-frontend/C08-agent-session.md), [C09](../phase-1-frontend/C09-inbox-approvals.md) |
| Tests | F17, unit: graph validation ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C12](../PROMPTS.md#c12) |

## Goal
Chain agents, approvals and actions into automations and watch a run progress, on a mock engine.

## Why
Workflows are a v1 feature, but the owner wants to understand them now; the UI is reused when the real engine lands (C28).

## Read first
- Wireframe **wf-workflows** (`ui_workflow` = canvas)
- `docs/ARCHITECTURE.html` §8 (nodes, run state machine, definition JSON)

## Scope
- Workflow list (active toggle, last run, schedule).
- Canvas builder (React Flow): node types Trigger / Agent / Approval / Condition / Action / Delay / Notify / Parallel; connect, delete, inspector (agent, prompt template with `{{…}}` variables, workspace, permission override, retries, timeout, output); Steps view alternative.
- Run now → mock run follows the state machine node by node; approval node pauses and appears in the Inbox; run log chips; open run as tasks.
- Versioning label (v7) and the definition JSON (read-only view).

## Out of scope
- Real engine + scheduler (C28).

## Deliverables
- Workflows list + builder + run view
- Mock workflow engine in packages/mock

## Progress
- [ ] List
- [ ] Canvas + node types
- [ ] Inspector
- [ ] Steps view
- [ ] Mock run engine (state machine)
- [ ] Approval node ↔ Inbox
- [ ] Run log
- [ ] Tests

## Done when
- [ ] **F17**: build a 3-node workflow (trigger → agent → approval), run it, approve, run succeeds.
- [ ] Unit tests: graph validation (no cycles except approval loop-back, every node reachable).

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
