# C07 · Agents (dense table) & agent builder

| | |
|---|---|
| Phase | Phase 1 · Frontend prototype (mock data) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C04](../phase-1-frontend/C04-app-shell.md) |
| Tests | F07 ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C07](../PROMPTS.md#c07) |

## Goal
Create, configure and manage agents: role, instructions, folders, tools and permission level.

## Why
Agents are the product’s main object; the builder makes the safety model concrete.

## Read first
- Wireframe **wf-agents**, the **Dense table** variant (owner confirmed `ui_agents` = table)
- Wireframe **wf-builder** (`ui_builder` = Tabs + live test panel, Confirmed)
- `docs/ARCHITECTURE.html` §7 (permission levels)

## Scope
- **Agents table** with a teams panel on the left: columns Agent (avatar + name), Team, Workspace, Permission (chip), Status (chip), Runs, Success, Last run, row menu. Sortable columns, search + filters (workspace, status, permission), selected-row highlight, header actions Install a team / New agent. Row click opens the builder.
- Builder tabs: Profile · Instructions (markdown editor) · Workspace & access (tree: None / Read / Write; protected paths locked) · Tools (built-in filesystem/terminal + connected integrations) · Permissions (3 levels, “always ask before” toggles, command allowlist) · Memory (which scopes it can read) · Triggers (link to workflows).
- Live test panel: read-only sandbox run with a mock stream.
- Create / edit / delete (confirm). Duplicate is optional (v1 feature).

## Out of scope
- Real tool wiring (C22).
- Cards and kanban layouts (not chosen).

## Deliverables
- Agents page (table + teams panel)
- Builder route
- Test panel

## Progress
- [ ] Agents table + sorting + filters + teams panel
- [ ] Builder tabs + form validation
- [ ] Access tree component
- [ ] Permissions tab
- [ ] Test panel (mock stream)
- [ ] Delete confirm
- [ ] Tests

## Done when
- [ ] **F07**: create an agent → a new table row shows the chosen permission chip; edits persist; delete removes the row.
- [ ] Sorting and filters work (unit test on the table model); the builder blocks save without a name; protected paths can’t be granted.

## Handoff notes
- 2026-11-29 (planning): switched to the confirmed Dense table layout (was a cards grid).
