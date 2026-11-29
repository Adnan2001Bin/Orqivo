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
- [ ] List + filters
- [ ] Detail pane + diff tabs
- [ ] Decisions + keyboard
- [ ] Always-allow → rule
- [ ] Timeout countdown
- [ ] Notifications + badge
- [ ] Tests

## Done when
- [ ] **F11**: approving in the Inbox resumes the waiting session; Always allow creates a rule.
- [ ] **F12**: an unanswered approval auto-denies after the timeout (virtual clock).

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
