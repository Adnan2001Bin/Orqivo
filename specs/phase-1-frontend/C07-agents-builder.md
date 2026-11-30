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
- [x] Agents table + sorting + filters + teams panel
- [x] Builder tabs + form validation
- [x] Access tree component
- [x] Permissions tab
- [x] Test panel (mock stream)
- [x] Delete confirm
- [x] Tests (unit + component pass locally; F07 E2E written, waits for CI)

## Done when
- [ ] **F07**: create an agent → a new table row shows the chosen permission chip; edits persist; delete removes the row. *(passes as a component test; the Playwright spec still has to pass in CI)*
- [x] Sorting and filters work (unit test on the table model); the builder blocks save without a name; protected paths can’t be granted.

## Handoff notes
- 2026-11-29 (planning): switched to the confirmed Dense table layout (was a cards grid).
- 2026-11-30 (session 1, branch `c07-agents-builder`, not pushed):
  - **Built:** Agents page (dense table: sortable columns with `aria-sort`, search + workspace/status/permission filters, all in the URL; Teams panel = the template each agent came from, “No team” last; row click or name opens the builder; the row menu has Edit / New task / Delete…; the last-opened row stays highlighted). Builder at `/agents/new` and `/agents/$agentId` (`?tab=` deep links) with tabs Profile · Instructions (Write/Preview) · Workspace & access · Tools · Permissions · Memory · Triggers, a live test panel, Discard, Save, and Delete with a confirm.
  - **Contract changes (`packages/shared`):** `AgentInput` gained `askBefore` (delete / commands / external / outsideWrites) and `memoryScopes`; new `testAgent(AgentTestInput) → { testId }` (sandbox run streamed as `task.event`s under `test-N`, no task or approval created, edits always blocked); new `isProtectedPath()` helper (`policy.ts`), which C20 must keep identical. Mock `DB_VERSION` 1 → 2 (old saved mock data reseeds). Mock `setFolderAccess` now refuses Read/Write on protected paths (`forbidden`, plus a denied audit entry).
  - **Decisions made (tell the owner):** (1) Folder access stays **per workspace** (shared by every agent in it), as F13 expects; the access tab says so. (2) “Always ask before” switches follow §7, so most are locked by the level: Read-only = never allowed, Assisted = always asked, Autonomous = deletes / external / outside writes always asked; only “commands not on the allowlist” is a real choice (Autonomous). (3) New agents need a name (unique, case-insensitive) and at least one workspace. (4) Duplicate was skipped (optional, v1). (5) The edit page's h1 is the agent's name (F01 updated: `/agents/dev-assistant` → “Dev Assistant”). (6) `openNewTask()` now takes an optional `{ agentId, workspaceId }` preset.
  - **Gotcha:** clicks in a Radix menu portal bubble through React to the table row's `onClick`; the row handler ignores events whose target isn't in its DOM.
  - **Not done:** no Playwriter pass in the owner's Brave this session (only unit/component tests); the mock policy doesn't read `askBefore` yet (C20 does it for real).
  - **Next step:** owner OK to push → CI runs F07 (+ F01 update) → fix → owner reviews `/agents` and the builder → 🔁 → ✅.
