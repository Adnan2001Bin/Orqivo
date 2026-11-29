# C13 · Monitoring dashboard & settings pages

| | |
|---|---|
| Phase | Phase 1 · Frontend prototype (mock data) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C04](../phase-1-frontend/C04-app-shell.md) |
| Tests | F18, F19 ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C13](../PROMPTS.md#c13) |

## Goal
See what agents did and how well, and control security, connection, data and plan settings.

## Why
Completes the screen set; the security settings are part of the trust story.

## Read first
- Wireframes **wf-monitoring** (`ui_monitoring` = dashboard), **wf-security**, **wf-settings**, **wf-billing**
- `docs/ARCHITECTURE.html` §12 (free→paid)

## Scope
- Monitoring: page header + view tabs (Overview / Agents / Tools / Usage (est.) / Errors / Schedules), date range, KPI cards with filter chips, tasks by agent (bars + tooltip), all tasks by result (donut + callouts), scheduled by agent, tasks over time; usage numbers labelled as estimates.
- Settings › Claude connection (mode A active, mode C card per decision, runtime checks, limits), Security & permissions (default level, protected paths, command policy, kill switch, audit log table with export), Data & privacy (telemetry toggles, export/delete data), Plan (Free beta, usage counters with ∞, Pro waitlist), Notifications, Advanced.
- `<Gate feature>` component wired to mock entitlements (renders normally in free_beta; dev panel can switch plan to preview gates).

## Out of scope
- Real metrics (C30) and billing (C33).

## Deliverables
- Monitoring page
- Settings pages
- Gate component

## Progress
- [ ] Monitoring layout + charts from mock metrics
- [ ] Claude connection page
- [ ] Security page + audit log
- [ ] Data & privacy
- [ ] Plan page + waitlist
- [ ] Gate component
- [ ] Tests

## Done when
- [ ] **F18**: monitoring renders from fixtures; changing the date range updates the numbers.
- [ ] **F19**: adding a protected path shows in the list and an audit entry appears.
- [ ] Plan page shows ∞ limits in free_beta; switching plan in the dev panel shows gates.

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
