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
- [x] Composer → createTask
- [x] Tiles + KPIs + tables
- [x] Live activity from events
- [x] Tasks grouped list + filters
- [x] Task detail drawer + retry
- [x] Tests (unit + RTL pass locally; E2E F05/F06 written, run in CI only)

## Done when
- [x] **F05** (Home part): creating a task from Home opens its session and events start streaming.
- [x] **F06**: failed task (S3) → detail → Retry → Running.
- [x] Live feed updates while S2 runs.

## Handoff notes

**2026-11-30 (session 1, branch `c06-home-tasks`, not pushed)**
- **Home** (`routes/_app/index.tsx` + `home/HomeSections.tsx`): title stays “Home” (shell tests and F00/F01/F03 rely on it); the greeting and live status line go in the header status (“Good evening · 1 agent running · 4 need you · Monday 30 Nov”). Composer: prompt + Agent/Workspace selects (first agent preselected; sidebar workspace scope wins), Enter runs, Shift+Enter new line → `createTask` → `/tasks/$taskId`. Quick tiles: New task (dialog), New agent, New workflow (→ `/workflows` until C12 adds “new”), Install a team (→ Marketplace). KPI cards link to `/tasks?status=<group>`. Active agents = active *tasks* (running → waiting → queued) with Stop / Open. Needs you = pending approvals (→ `/inbox/$id`) + `needs_input` tasks (→ session). Live activity = last 8 audit entries + live `task.event`s (live rows carry `data-live`).
- **Tasks** (`routes/_app/tasks.index.tsx`): groups Running / Needs you / Queued / Failed / Done / Cancelled (empty groups hidden; Cancelled added because the mock has that status). Filters live in the URL (`status`, `agent`, `trigger`, `q`); workspace uses the sidebar scope. Export CSV = filtered list (formula-injection safe). `?task=T-138` opens the drawer.
- **Drawer** (`tasks/TaskDetail.tsx`): timeline from events, Why it failed + fixes (policy denial → “Grant write access to <folder>”, found from the blocked tool call’s path; “Edit <agent>”), artifacts (files, commands, report), footer Retry / Cancel / Open session / Export report. Retry switches the drawer to the new run. The Sheet is modal, so the page behind is aria-hidden (tests query the dialog).
- **Session stub** (`tasks.$taskId.tsx`): header + a plain live “Session events” log so F05 works end to end. **C08 replaces it.** F01 and App tests now look for the h1 “T-142” instead of “Session”.
- Pure logic in `tasks/task-logic.ts` (unit tested); `StatusRing`, `PriorityBars`, `TaskStatusChip`, `useNow` in `tasks/parts.tsx` (C08/C09 can reuse).
- **Flake found and fixed (CI run 46428817631):** the F05 RTL test read the session h1 as soon as “T-143” appeared. The header shows the id before the task loads, so it sometimes got only “T-143”. The test now waits for the full title. The app was fine.
- **Brave check (Playwriter, 2026-11-30):** Home, composer → T-143 session streaming at 1×, Tasks list, T-138 drawer → Grant write access → Retry → T-144 Running → Completed (2 files + report): all work, no console errors, light + dark look right. Fixed from it: the session stub printed every streamed chunk on its own line (now merged). Noted, not fixed: the success toast sits over the drawer’s footer buttons for a few seconds (shell Toaster position; revisit in C14 polish). The owner’s localStorage was backed up and restored.
- Not done: F05/F06 E2E not run (CI only).
- **CI:** 3 runs. (1) RTL flake identified and fixed. (2) axe: the KPI link aria-labels didn't contain their visible text; F06 spec targeted the dialog by a label Radix overrides. Both fixed. (3) green, [run 46429977262](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46429977262).
- 2026-11-30: owner approved; fast-forward merged into `main`. **C06 ✅.** Carry-overs: session page is a stub until C08; success toast overlaps the drawer footer for a few seconds (C14).
