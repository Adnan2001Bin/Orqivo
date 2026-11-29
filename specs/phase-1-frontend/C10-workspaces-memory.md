# C10 · Workspaces & memory

| | |
|---|---|
| Phase | Phase 1 · Frontend prototype (mock data) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C04](../phase-1-frontend/C04-app-shell.md) |
| Tests | F13, F14 ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C10](../PROMPTS.md#c10) |

## Goal
Manage the folders agents work in and the memory they use, transparently.

## Why
Local folders + editable memory are the local-first promise.

## Read first
- Wireframes **wf-workspaces** (`ui_workspaces` = cards) and **wf-memory**
- `docs/ARCHITECTURE.html` §9 (memory layers)

## Scope
- Workspaces: preview cards (folder tree thumb, agents, last activity), quick tiles (Add folder, Clone repo, New project, From template), drawer with folder access tree (edit), assigned agents, CLAUDE.md editor, activity.
- Memory: scope tabs (Global / Workspace / Agent), search, pinned items, agent suggestions (Save / Edit / Dismiss), knowledge documents (mock upload + indexing progress), per-agent read access toggles.

## Out of scope
- Real files, git and FTS (C21, C22).

## Deliverables
- Workspaces page + drawer
- Memory page

## Progress
- [ ] Workspace cards + tiles
- [ ] Drawer + access tree editing
- [ ] CLAUDE.md editor
- [ ] Memory scopes + search
- [ ] Suggestions flow
- [ ] Knowledge docs mock
- [ ] Tests

## Done when
- [ ] **F13**: changing folder access persists and shows up in the agent builder’s access tab.
- [ ] **F14**: approving a memory suggestion adds it to the right scope.

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
