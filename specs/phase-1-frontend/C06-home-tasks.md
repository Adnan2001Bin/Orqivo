# C06 · Home (control center) & Tasks

| | |
|---|---|
| Phase | Phase 1 · Frontend prototype (mock data) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C04](../phase-1-frontend/C04-app-shell.md) |
| Tests | F05 (part), F06 ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C06](../PROMPTS.md#c06) |

## Goal
The daily starting point (ask an agent, see what’s running, what needs you) and the full task history.

## Why
Shows the core loop: give a task → watch it → step in when asked.

## Read first
- Wireframes **wf-home** (`ui_home` = control) and **wf-tasks** (`ui_tasks` = grouped)

## Scope
- Home: greeting + live status line, composer (agent + workspace pickers; Enter → `createTask` → open session), quick-create tiles, KPI cards, active agents table (Stop / Open), Needs you (approvals + questions), Live activity feed from the event stream.
- Tasks: grouped by status (Running / Needs you / Queued / Failed / Done), IDs, priority bars, status rings, filters, export (mock CSV).
- Task detail drawer: timeline, failure reason + fix actions (e.g. “Grant write access” → workspace access), artifacts, Retry, Open session.

## Out of scope
- The session screen itself (C08); a stub route is fine until then.

## Deliverables
- Home page
- Tasks page + detail drawer

## Progress
- [ ] Composer → createTask
- [ ] Tiles + KPIs + tables
- [ ] Live activity from events
- [ ] Tasks grouped list + filters
- [ ] Task detail drawer + retry
- [ ] Tests

## Done when
- [ ] **F05** (Home part): creating a task from Home opens its session and events start streaming.
- [ ] **F06**: failed task (S3) → detail → Retry → Running.
- [ ] Live feed updates while S2 runs.

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
