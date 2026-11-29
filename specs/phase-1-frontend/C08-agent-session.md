# C08 · Agent session (the core experience)

| | |
|---|---|
| Phase | Phase 1 · Frontend prototype (mock data) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 3 sessions |
| Depends on | [C06](../phase-1-frontend/C06-home-tasks.md), [C07](../phase-1-frontend/C07-agents-builder.md) |
| Tests | F08, F09, F10, F05 (session part) ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C08](../PROMPTS.md#c08) |

## Goal
Watch an agent work live, answer its questions, approve its actions, review and revert its changes.

## Why
This is the product’s heart; it must feel trustworthy and alive.

## Read first
- Wireframe **wf-session** (`ui_session` = three, `ui_session_list` = rich, `ui_output` = chat)
- `docs/ARCHITECTURE.html` §6 (runtime flow, normalized events), §7 (approvals)

## Scope
- Three panes: rich session list (In progress / Needs you / Done today; status line, task + PR chips), conversation, changes panel. Sidebar collapses to the rail.
- Conversation: user message, plan checklist, tool-call chips (expand input/output), **agent question cards** (pick an option, recommended first, “Something else…”), **inline approval card** with diff + Approve / Deny (with note) / Always allow, usage line (labelled estimate).
- Composer: follow-up suggestions, `/command · @file · $skill` hints (mock), permission mode select, send / mic button (mock).
- Changes panel: PR card (mock), checkpoint chip, changed files with diff view and per-file revert, “Revert all”, commit message + Commit (mock).
- Output toggle Chat / Terminal (mock terminal text) / Split; Stop (cancel), Retry; several sessions running in parallel.

## Out of scope
- Real runtime (C19); Monaco diff (real app); real git (C21).

## Deliverables
- Session route + components (stream, question, approval, composer, changes panel)

## Progress
- [ ] Three-pane layout + rich session list
- [ ] Event stream renderer (messages, plan, tools)
- [ ] Question card
- [ ] Approval card + diff
- [ ] Composer
- [ ] Changes panel + revert
- [ ] Chat / Terminal / Split
- [ ] Cancel / retry / parallel
- [ ] Tests

## Done when
- [ ] **F08**: S1 asks a question → picking option 1 continues the run.
- [ ] **F09**: approval → Approve → file appears in Changes → Revert removes it.
- [ ] **F10**: Deny with note → agent adapts; Stop → Cancelled; Retry → new run.
- [ ] Two sessions run in parallel; switching keeps both streams intact.

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
