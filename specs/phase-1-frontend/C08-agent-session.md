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
- [x] Three-pane layout + rich session list
- [x] Event stream renderer (messages, plan, tools)
- [x] Question card
- [x] Approval card + diff
- [x] Composer
- [x] Changes panel + revert
- [x] Chat / Terminal / Split
- [x] Cancel / retry / parallel
- [x] Tests (unit + component + F05/F08/F09/F10 E2E, green in CI)

## Done when
- [x] **F08**: S1 asks a question → picking option 1 continues the run. *(green in CI, [run 46639372626](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46639372626))*
- [x] **F09**: approval → Approve → file appears in Changes → Revert removes it. *(green in CI, [run 46639372626](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46639372626))*
- [x] **F10**: Deny with note → agent adapts; Stop → Cancelled; Retry → new run. *(green in CI, [run 46639372626](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46639372626))*
- [x] Two sessions run in parallel; switching keeps both streams intact. *(component test)*

## Handoff notes
- 2026-12-01 (session 1, branch `c08-agent-session`, not pushed):
  - **Built:** `/tasks/$taskId` is now the full session, laid out full-bleed (new route option `fullBleed`) with the sidebar on the rail. Three panes: rich session list (In progress / Needs you / Done today, search, status line, task + approval/question chips); conversation (header with status, Chat / Terminal / Split in `?view=`, Stop or Retry; plan bar; structured chat: user bubbles, merged agent text, expandable tool calls with input/output, question card with “Recommended” first + “Something else…”, inline approval card with policy reason, risk, diffs, Approve / Deny with note / Always allow, the report rendered as Markdown; usage line labelled as an estimate); changes panel (branch + checkpoint chips, mock PR card, changed files with diffs, per-file Revert, Revert all with confirm, mock Commit). Composer: follow-up suggestions, `/command · @file · $skill` hint, permission mode select (preview toast), mic (toast), Send / Enter.
  - **Contract (`packages/shared`):** new `plan` task event (whole checklist each time; maps to Claude Code's TodoWrite in C19) and optional `diff` on `file.changed`. Mock S1 publishes a 7-step plan and diffs; consecutive streamed messages now start a new paragraph.
  - **Fixed along the way:** `?scenario=` started twice in dev (StrictMode double effect) → ref guard in `App.tsx`. Shared `Markdown` moved to `shell/Markdown.tsx` (+ bold, numbered lists).
  - **Gotchas:** the stream stays pinned to the bottom via a ResizeObserver (approval cards load after their event); only real user scrolling unpins it (wheel/touch/scroll keys/scrollbar), since Playwright and focus scroll by code. “Done today” uses the real clock, so in RTL tests (virtual clock on 30 Nov) finished sessions drop out of the list. Cards re-mount when they change group, so tests must re-query.
  - **Playwriter pass (owner's Brave):** S1 question → approve → 3 files → revert one, deny-with-note path, retry, Split view, no console errors; localStorage backed up and restored exactly; tabs closed.
  - **Next step:** owner OK to push → CI runs F05/F08/F09/F10 → fix → owner review → ✅. Ideas for C14: breadcrumb shows only the id; Stop for a run at instant speed isn't reachable (fine).
- 2026-12-01 (session 1, end): owner approved. First CI run failed only axe `color-contrast` in the session (green/red result text on the grey tool chips; ghost “Something else…” on the tinted question card): result text is now `text-ink` with colored icons, the button is secondary. CI green ([run 46639372626](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46639372626): 64 E2E + 3 visual). C08 ✅, merged into `main`.
