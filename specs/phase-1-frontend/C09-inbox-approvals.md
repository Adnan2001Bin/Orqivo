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
- [x] **F11**: approving in the Inbox resumes the waiting session; Always allow creates a rule.
- [x] **F12**: an unanswered approval auto-denies after the timeout (virtual clock).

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
- 2026-12-01 (session 1, CI): owner said push. Run 1 failed: (a) after a decision the Inbox auto-advanced even when the user had already clicked another item (real bug; now it only advances from the decided item), (b) axe color-contrast on green “+” diff lines in light mode (DiffView lines are now ink text on the tint; also fixes the session), (c) F12 pressed Ctrl+Shift+D before the lazy dev panel loaded (test retries until it opens). Run 2 green but F11 flaked: D focused the note one tick late, so the first typed key was lost (real bug; the note now autofocuses as it opens). Run 3 green ([run 46644434195](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46644434195): 67 E2E + 3 visual); its only retry was the existing C06 F06 drawer axe check (contrast on a button, probably measured mid-animation), noted for C14. **Next step:** owner tries the Inbox, answers the R-key question, approves → merge.
- 2026-12-01 (session 1, second Playwriter pass, owner asked): current branch in the owner's Brave, mock reset. D → note focused at once, typed “Not this week” kept whole, denial shows the note; auto-advance only from the decided item (approve A-4 then click A-3 → stays on A-3); S on A-2 → “Rule saved: Always allow the command npm test”; R → `/tasks/T-141`; dark mode (theme set to dark temporarily): diffs readable, chips fine; A-1 countdown 23h 57m → Skip ahead → “Expired: auto-denied after the timeout with no answer”. No app console errors (one `cssText` error came from the plain SVG page used to back up/restore storage, not the app). Fixed: Inbox URLs no longer carry `?filter=all`. Noted: a denied seeded approval's follow-up notifies “<task> is done” (generic wording; the report says “finished without the denied step”), idea for C14. localStorage (incl. the owner's light theme) restored exactly; tab closed.
- 2026-12-01 (end): owner approved; R = open session accepted. CI green ([run 46645802991](https://github.com/Adnan2001Bin/Orqivo/actions/runs/46645802991)). C09 ✅, merged into `main`.
