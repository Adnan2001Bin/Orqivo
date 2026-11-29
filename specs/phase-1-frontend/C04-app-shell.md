# C04 · App shell, navigation, command palette & settings frame

| | |
|---|---|
| Phase | Phase 1 · Frontend prototype (mock data) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C02](../phase-0-setup/C02-design-system.md), [C03](../phase-0-setup/C03-mock-backend.md) |
| Tests | F01, F02, F03 (part) ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C04](../PROMPTS.md#c04) |

## Goal
The frame every screen lives in, matching the App shell wireframe and the current UI decisions.

## Why
Every later chunk plugs a page into this frame.

## Read first
- Wireframe **wf-shell** + Theme studio
- Decisions `ui_nav`, `ui_sidebar_head`, `ui_inbox`, Theme group
- `docs/ARCHITECTURE.html` §7 (Stop all)

## Scope
- Routes for every page: Home, Agents, Agent builder, Session, Workspaces, Tasks, Workflows, Inbox, Integrations, Memory, Marketplace, Monitoring, Settings/*, Onboarding, `/dev/ui`. Unbuilt pages show a placeholder.
- Sidebar: grouped Work / Automate / Configure / Insights; workspace switcher; **New task** + search; live Inbox badge; plan card “Free beta · Founding member”. Collapses to an icon rail on Session and Workflow editor pages.
- Top bar: back/forward, breadcrumb, runtime pill (mock states; click → Settings › Claude connection), **Stop all** (confirm when there are uncommitted changes; shortcut Ctrl+Shift+.), notifications, avatar. Status bar: running / waiting counts, active session, versions.
- Command palette (Ctrl K): navigate, New task, Stop all, run workflow, go to workspace.
- Settings frame with sub-nav; **Settings › Appearance** has the same switches as the Theme studio (style, mode, accent, font, corners, effects, case), persisted.
- Toasts, notification centre, error boundary, loading skeleton pattern.

## Out of scope
- Page content (C05–C13).

## Deliverables
- Layout components, router, palette, settings frame, Appearance page

## Progress
- [ ] Router + placeholders for all routes
- [ ] Sidebar (+ rail collapse)
- [ ] Top bar + runtime pill + Stop all
- [ ] Status bar
- [ ] Command palette
- [ ] Settings frame + Appearance
- [ ] Toasts / error boundary / skeletons
- [ ] E2E + unit tests

## Done when
- [ ] **F01**: E2E visits every route with no console errors.
- [ ] **F03** (shell part): Stop all → confirm → running mock tasks become Cancelled.
- [ ] **F02**: theme changes in Settings › Appearance persist across reload.
- [ ] Ctrl K opens the palette; Ctrl+Shift+. triggers Stop all.

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
