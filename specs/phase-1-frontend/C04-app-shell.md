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
- [x] Router + placeholders for all routes
- [x] Sidebar (+ rail collapse)
- [x] Top bar + runtime pill + Stop all
- [x] Status bar
- [x] Command palette
- [x] Settings frame + Appearance
- [x] Toasts / error boundary / skeletons
- [x] Unit + component tests (pass locally)
- [x] E2E specs F01, F02 (Appearance part), F03: green in CI

## Done when
- [x] **F01**: E2E visits every route with no console errors.
- [x] **F03** (shell part): Stop all → confirm → running mock tasks become Cancelled.
- [x] **F02**: theme changes in Settings › Appearance persist across reload.
- [x] Ctrl K opens the palette; Ctrl+Shift+. triggers Stop all.

## Handoff notes

### 2026-11-30 · done (Claude)

Badge and textarea fixes green in CI ([run 46423429912](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46423429912): 49 E2E + 3 visual; gallery baselines unchanged). Owner approved; merged into `main`. C04 ✅. For later chunks: plug pages in by replacing the placeholder in `routes/_app/<page>.tsx`, keeping its `staticData.crumbs` (and `collapseNav` for editors); use `PageSkeleton` while loading, `useWorkspaceScope()` for the sidebar scope, `useNewTask()` / `useStopAllAction()` for the shell actions.

### 2026-11-30 · owner feedback: rounded textarea (Claude)

The New task textarea had pill corners. Root cause in `packages/ui`: `cn` (tailwind-merge) did not know our named tokens (`rounded-card/ctl/in`, `shadow-card/pop`), so the Textarea's inherited `rounded-ctl` (999px in Phoenix) and its arbitrary `[border-radius:min(…,12px)]` override both survived and the pill won. Fixed: `cn` now uses `extendTailwindMerge` with those radius/shadow tokens, and Textarea uses `rounded-in` (11px Phoenix · 8px soft · 3px sharp). Tests: cn token merging, Textarea radius. Any other component that overrides radius/shadow via className now merges correctly too. The gallery shows a Textarea, so the F20 gallery baselines may need refreshing (intended change).

### 2026-11-30 · owner feedback: rail badge (Claude)

In rail mode the Inbox badge sat at -right-1/-top-1, outside the 40px link, so the nav scroll area clipped it and showed a horizontal scrollbar. Now it is a smaller badge (16px, 9px text, ring in the chrome colour) at right-0.5/top-0.5 inside the link, and the nav list has overflow-x-hidden. F01 checks the badge stays inside the rail with no sideways scroll.

### 2026-11-30 · owner feedback: sidebar collapse (Claude)

Owner asked for a sidebar collapse option. Added a toggle at the far left of the top bar (PanelLeftClose/Open icon, tooltip, aria-expanded + aria-controls="app-sidebar") and **Ctrl/⌘+B**. The choice persists as `orqivo.sidebarCollapsed`. Session and Workflow editor still start as the rail; toggling there expands it for that visit only and does not change the saved choice (`shell/sidebar-state.ts`, `railState`). Tests: unit (railState, shortcut), App.test (toggle, remembered, Ctrl+B, Session expand), F01 E2E (toggle, navigate while collapsed, reload, Ctrl+B).

### 2026-11-30 · session 1, CI (Claude)

Pushed (owner OK). The first CI run failed on axe (the workspace switcher's accessible name did not contain its visible text; aria-haspopup on a span wrapping the bell; small green status-bar text below 4.5:1) and on unknown paths rendering Not found without the shell. Fixed: the switcher uses its visible text as its name (aria-label only in rail mode), the bell's PopoverTrigger sits on the button with the unread dot beside it, status-bar labels are neutral (the dots keep the colour), and a catch-all `routes/_app/$.tsx` renders NotFound inside the shell. Second run green: 48 E2E + 3 visual ([run 46420379220](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46420379220)); gallery baselines unchanged. **Next:** owner review → merge into `main`.

### 2026-11-30 · session 1 (Claude)

**What changed** (branch `c04-app-shell`, off `main`):
- **Routes:** the pathless layout `routes/_app.tsx` is the shell. Every page lives under `routes/_app/`; unbuilt ones render `PagePlaceholder` (header + “built in chunk Cxx”). Paths: `/`, `/agents`, `/agents/new`, `/agents/$agentId` (builder), `/tasks`, `/tasks/$taskId` (**Session**; matches the mock's notification hrefs), `/workspaces(/$workspaceId)`, `/workflows(/$workflowId)` (editor), `/inbox(/$approvalId)`, `/integrations`, `/memory`, `/marketplace`, `/monitoring`, `/settings/{account,claude,appearance,notifications,security,data,plan,advanced}` (`/settings` redirects to Account). `/onboarding` and `/dev/*` sit outside the shell (new `routes/dev.tsx` layout). `__root` is now a bare `Outlet`, so each layout owns exactly one `<main>`.
- **Route meta:** `staticData.crumbs` (static, or `(params) => …`) drives the breadcrumb; `staticData.collapseNav` switches the sidebar to the icon rail (Session, Workflow editor). Typed in `shell/route-meta.ts`.
- **Shell** (`src/renderer/src/shell/`): `Sidebar` (workspace switcher → scope context persisted as `orqivo.workspaceScope`; New task + search; Work/Automate/Configure/Insights; live Inbox badge; plan card from entitlements), `TopBar` (back/forward, breadcrumb, `RuntimePill` → /settings/claude, Stop all, `NotificationCenter` popover, profile menu), `StatusBar`, `CommandMenu`, `stop-all.tsx`, `new-task.tsx`, `settings.tsx` (frame + Appearance), `states.tsx` (placeholder, `PageSkeleton` as the router's pending component, `RouteError`, `NotFound`, `AppErrorBoundary`).
- **Stop all:** fetches fresh tasks + workspaces. Nothing active → toast. Confirm dialog only when an active task's workspace has uncommitted files (git, or the task's own changes); otherwise it stops at once. Same action from the button, the palette and **Ctrl/⌘+Shift+.** (matched on `code === 'Period'`, because Shift+. reports `>`).
- **Inbox badge** = pending approvals + unread non-approval notifications.
- **Theme persistence:** the ThemeProvider store writes localStorage (boot cache, applied before paint) **and** `client.saveSettings({ theme })`. `ThemeSync` reconciles once at startup: a local cache wins and is written to settings; with no cache, the settings theme is adopted. (Adopting settings unconditionally broke the gallery tests that seed `orqivo.theme`.)
- **UI kit additions** (`packages/ui`): `Skeleton`, `Popover*`, `DropdownMenu*` (+ tests).
- **Small extras (owner may veto):** a minimal “New task” dialog (agent + workspace + prompt → createTask → session route) so the button and palette item work before C06; **Ctrl/⌘+N** opens it; a palette “Switch to light/dark mode” item. `__APP_VERSION__` (desktop package.json, currently 0.0.0) feeds the status bar.
- **Old tests changed:** F00 now expects Home in the shell (h1 “Home” instead of the placeholder “Orqivo”). The repo guardrail accepts the home route at `routes/_app/index.tsx`.

**Tests:** 44 desktop + 69 ui unit/component tests pass locally. `App.test` covers the frame, every route, rail collapse, not found, palette, Stop all confirm → cancelled, Keep running, Appearance → settings, and both ThemeSync directions. E2E written: `F01-routes.spec.ts` (27 routes in the right frame, nav + back, not found, runtime pill, Ctrl K, axe dark/light on the shell), `F03-stop-all.spec.ts`, and the F02 Appearance part. **They haven't run yet**: E2E runs in CI only, and the branch isn't pushed.

**Gotchas:** `routeTree.gen.ts` regenerates on `pnpm build` / `pnpm dev`; run one before `typecheck` after adding routes. The desktop tests have no jest-dom: use `getAttribute`, not `toHaveAttribute`. The `F20-gallery` visual baselines should be unchanged (/dev/ui keeps the same DOM), but confirm in CI.

**Next step:** owner OKs pushing `c04-app-shell` → read the CI run (F00–F03 + visual) and fix anything red → owner tries the shell (`pnpm dev` or `pnpm dev:electron`) → 🔁 review → merge.
