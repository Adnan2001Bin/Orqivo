# C09 · Inbox, approvals & notifications

| | |
|---|---|
| Phase | Phase 1 · Frontend prototype (mock data) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 1–2 sessions |
| Depends on | [C08](../phase-1-frontend/C08-agent-session.md) |
| Tests | F11, F12 ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C09](../PROMPTS.md#c09) |

## Goal
One place for everything that needs the user: approvals, agent questions, failures, finished reports.

## Why
Human-in-the-loop only works if requests are easy to find and quick to answer.

## Read first
- Wireframe **wf-approvals** (`ui_inbox` = inbox, `ui_approvals` = split)
- `docs/ARCHITECTURE.html` §7

## Scope
- Inbox list with filters (All / Approvals / Questions / Failures / Reports) + detail pane: why, policy chips, diff preview with file tabs, risk level.
- Approve / Deny… (note goes back to the agent) / Always allow (creates a rule visible later in Security), with keyboard shortcuts A / D / S / R.
- Auto-deny countdown (timeout from settings); OS-style notification + in-app toast when an agent starts waiting; sidebar badge.

## Out of scope
- Real approval service (C20).

## Deliverables
- Inbox route
- Notification + toast wiring
- Rules store in mock

## Progress
- [x] List + filters
- [x] Detail pane + diff tabs
- [x] Decisions + keyboard
- [x] Always-allow → rule
- [x] Timeout countdown
- [x] Notifications + badge
- [x] Tests

## Done when
- [ ] **F11**: approving in the Inbox resumes the waiting session; Always allow creates a rule.
- [ ] **F12**: an unanswered approval auto-denies after the timeout (virtual clock).

## Handoff notes
- 2026-12-01 (session 1, branch `c09-inbox-approvals`, not pushed):
  - **Built:** `/inbox` and `/inbox/$itemId` (was `$approvalId`; the id is an approval `A-…` or a notification `N-…`), list + detail. List: what needs you first (pending approvals, open questions), then newest first; kind icon, agent avatar · workspace, risk / Question / Failure / Report chip, age; `?filter=` All / Approvals / Questions / Failures / Reports with counts of what still needs a look. Detail: agent + title + workspace · task · age, risk; **Why** (agent's reason + policy chip); **Preview** (diff tabs per file, `$ command`, message preview for external sends); Approve / Deny… (note to the agent) / Always allow `<pattern>`, Open session; decided state (by you / policy / timeout, note, “Rule saved … Settings › Security”); auto-deny countdown on the backend clock. Questions are answered in place (reuses the session's `QuestionCard`); failures show the error + Retry; reports render the task's Markdown result. Opening an item marks its notification read (an approval's own notification too).
  - **Keys:** A approve · D deny (focuses the note) · S always allow (save a rule) · R open session · J/K or ↑/↓ move. The spec only said “A / D / S / R”; R = open the session is my reading. After a decision the next open item is selected.
  - **Alerts:** `shell/attention-alerts.tsx` toasts new approvals/questions with a Review action, and shows an OS notification when the window isn't focused and Settings › Notifications › desktop is on (Electron grants permission; a browser needs it granted). No toast while you're on the Inbox or in the session that asked. Sidebar badge was already live (C04).
  - **Contract:** `rulePatternFor` + `ruleLabel` in `packages/shared/policy.ts` (the mock now uses it; a root file no longer becomes `README.md/**`). `useBackendNow()` in the client layer reads the mock's virtual clock (countdowns follow 5×, Skip ahead and tests). `QuestionCard` exported from `session/Transcript.tsx`.
  - **Tests:** 21 new desktop unit tests (inbox-logic + RTL: list/filters/diff tabs, F11 approve resumes T-142, F11 always allow → rule, keyboard D/A, F12 expiry at 23h, question answered from the Inbox, toast → Review) + 4 shared. F11/F12 E2E written (CI only). F01's `/inbox/A-1` row now expects h1 “Inbox”.
  - **Playwriter pass (owner's Brave, existing dev server):** keyboard approve, S1 question answered from the Inbox, its approval arrives live with 3 diff tabs, approve → Open session → report, injected approval on Home toasts; no console errors; localStorage backed up and restored exactly; tab closed. The owner's saved theme is light, so dark mode was checked only via the E2E axe test.
  - **Not here (by plan):** the rules list in Settings › Security (C13); sound for notifications (mock).
  - **Next step:** owner OK to push → CI runs F01/F11/F12 → fix → owner review → ✅.
