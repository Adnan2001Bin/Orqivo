# C05 · Onboarding (template-first) & first-run empty states

| | |
|---|---|
| Phase | Phase 1 · Frontend prototype (mock data) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 1 session |
| Depends on | [C04](../phase-1-frontend/C04-app-shell.md) |
| Tests | F04 ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C05](../PROMPTS.md#c05) |

## Goal
A new user goes from install to a running first task by picking **what they want help with**, and understands the connection and safety model on the way.

## Why
Onboarding is where the Claude-connection rules become visible: API key by default, never Claude.ai credentials. Template-first gets users to value fastest (owner confirmed `ui_onboarding` = Template-first).

## Read first
- Wireframe **wf-onboarding**, the **Template-first** variant (“What should your agents help with?”)
- Decisions `ui_onboarding` = template (Confirmed), `claude_mode` = API key first (Confirmed), `default_perm` = Read-only (Confirmed)
- `docs/ARCHITECTURE.html` §5 (connection modes + non-negotiables)

## Scope
- **Step 1 · Account** (mock sign-in; email only).
- **Step 2 · Connect Claude**: API key field, format check, fake verify, “stored in your OS keychain” message, with a small system check inline (simulated checks with fix-it states). The Claude Code sign-in card shows “Optional · after legal OK” and stays disabled unless a dev flag is on. Never ask for Claude.ai credentials.
- **Step 3 · What should your agents help with?** Six goal cards (Build software, Write & market content, Research topics, Run my business, Organize files, Personal assistant). The right panel previews the team for the chosen goal: agents, their permission levels, workflows, required tools.
- **Step 4 · Folder & permissions**: mock folder picker with a tree; permissions review (default Read-only; nothing is granted silently); **Install team & start** → first task → session running S1.
- First-run empty states: no agents, no workspaces, no tasks, each with a primary action (“Browse templates”, “Add folder”, “Ask an agent”).

## Out of scope
- Real key storage (C18).
- The session screen itself (C08). Until it exists, “Install team & start” can land on the session stub route.
- The checklist and stepper variants (not chosen).

## Deliverables
- Onboarding route with 4 steps
- Team preview panel (reads templates from the mock client)
- Empty states

## Progress
- [x] Step routing + progress indicator (“Step 3 of 4”)
- [x] Account step (mock)
- [x] Connect Claude step + inline system check (rules respected)
- [x] Goal cards + team preview panel
- [x] Folder picker mock + permissions review
- [x] Install team & start → first task → session
- [x] First-run empty states
- [x] Tests (unit + RTL; F04 E2E green in CI)

## Done when
- [x] **F04**: E2E picks “Build software”, installs the Full-Stack Dev Team into a folder and lands in a running session. (Green in CI, [run 46654567307](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46654567307).)
- [x] An invalid key shows an inline error; the team preview changes with the chosen goal; permissions default to Read-only. (RTL)
- [x] No screen asks for a Claude.ai email or password. (RTL checks every step; F04 too)

## Handoff notes
- 2026-11-29 (planning): rewritten for the confirmed Template-first onboarding (was a 7-step wizard).
- 2026-12-01 (Claude): built on `c05-onboarding`.
  - **Contract** (`packages/shared`): Settings gain `account.email` and `onboarding.completedAt`. New client calls: `connectApiKey` (only a masked hint is stored), `runSystemCheck` (runtime, connection, 1-turn test, git; each with a fix text), `browseFolders`, `addWorkspace` (folders start at Read, protected paths at None, same root = same workspace; C10 reuses it). `installTemplate` takes `permissionLevels` per agent key. `connection.ts` has `apiKeyProblem` / `maskApiKey`: a format check, and Claude subscription tokens (`sk-ant-sid…`, `sk-ant-oat…`, `sk-ant-ort…`) are refused with a plain message.
  - **Mock**: DB v3. `controls.firstRun()`, `?fresh=1` and dev panel **First run** give a brand-new install (no account, key, agents, workspaces or tasks; templates and built-ins present). The demo seed counts as onboarded, so existing tests and E2E are unaffected. A key containing “revoked” is refused (simulated verify). Dev panel runtime state `error` / `not_found` shows the fix-it states.
  - **UI**: `/onboarding?step=&goal=&ws=`. A URL can't skip ahead, and the step is pinned in the URL on arrival, so verifying a key doesn't jump ahead by itself (a real bug the RTL test found). `_app` redirects to onboarding until `completedAt` is set. Step 2: API key card (password field, Verify, Console link) and a disabled Claude Code sign-in card (“Optional · after legal OK”; `VITE_ORQIVO_MODE_C=1` in dev only enables a toast). Step 3: six goal cards (radio inputs) and the team preview (agents at the default level, workflows, tools, permissions summary). Step 4: lazy folder tree → workspace → `AccessTree` (its `level` prop is now optional) + per-agent level selects (Read-only by default, “Template suggests …” shown) + an editable first task → install → first task (generic run) → `/tasks/T-1`. “Skip, I’ll set up myself” from step 3 on.
  - **To confirm with the owner**: the template suggests Assisted for Dev Assistant and Tester, but onboarding installs everyone Read-only unless the user raises them (`default_perm` = Read-only, “nothing is granted silently”). The first task uses the generic run, not S1 (S1 is tied to the seeded workspace).
  - **Empty states**: Agents (Browse templates + New agent), Tasks (Ask an agent; the New task dialog points to templates when there are no agents), Workspaces (Add folder dialog with the same picker; the rest of that page is still C10's placeholder).
  - **Not done**: no Playwriter pass in the owner's Brave yet; F04 not run (CI only).
  - **Next step**: owner OKs the push → CI (F04; F01 `/onboarding` now expects h1 “What should your agents help with?”) → owner tries `/?fresh=1` (or dev panel › First run) → approve → merge.
- 2026-12-01 (Claude, owner decisions):
  - **Read-only on install: confirmed by the owner.** Added **Use template suggestions** to the review step: one click raises the agents whose template suggests more (Full-Stack: Dev Assistant and Tester → Assisted). It changes only the selects, so the review shows the result (“You raised: …”) before anything is installed; **Back to Read-only** undoes it. It only appears when a template suggests something above the default. Logic: `suggestedLevels`, `matchesSuggestions`. Covered by RTL (apply → undo → apply → install installs those levels) and F04.
  - **Generic first run: OK for C05 (owner).** The S1-style first task moved to C14 as a Progress item: a workspace-agnostic S1 variant (question → approval → file change) on the folder the user picked.
  - Test fix: the session h1 is “T-1 · <title>”; the tests matched “T-1” exactly and only passed when they caught the heading before the title loaded (same race as C06). They now match `/^T-1 · /`.
  - **Next step**: CI on `c05-onboarding` (pushed with the owner's OK) → owner tries `/?fresh=1` → approve → merge.
- 2026-12-01 (Claude, CI): pushed `c05-onboarding`. Run 1: F04 locators too loose (“Read-only” also matched the preview sentence; “blog” / “furniture-shop” also matched the “Show folders in …” toggles); made exact. Run 2: main F04 flow green; the empty-states test's axe check ran while a toast was animating in over a stacked one (mid-opacity → color-contrast on the toast description). The same token pair passes AA in the ui unit tests, so F04 now runs axe on the Workspaces empty state and the open Add folder dialog, before any toast. Run 3 green ([run 46654567307](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46654567307): 70 E2E + 3 visual). The known flaky F06 drawer axe check passed on retry in run 1 (already noted for C14). C05 🔁.
  - **Next step**: owner tries `/?fresh=1` (or dev panel › First run) → approve → fast-forward merge into `main`.
- 2026-12-01 (owner): tried the flow on the dev server (`/?fresh=1`, fake test key) and approved. C05 ✅; `c05-onboarding` fast-forward merged into `main` and pushed.
