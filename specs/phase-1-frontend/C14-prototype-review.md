# C14 · Prototype polish, feature tour & owner review (M1)

| | |
|---|---|
| Phase | Phase 1 · Frontend prototype (mock data) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude + Owner |
| Estimate | 2 sessions |
| Depends on | [C05](../phase-1-frontend/C05-onboarding.md), [C06](../phase-1-frontend/C06-home-tasks.md), [C07](../phase-1-frontend/C07-agents-builder.md), [C08](../phase-1-frontend/C08-agent-session.md), [C09](../phase-1-frontend/C09-inbox-approvals.md), [C10](../phase-1-frontend/C10-workspaces-memory.md), [C11](../phase-1-frontend/C11-integrations-marketplace.md), [C12](../phase-1-frontend/C12-workflows-ui.md), [C13](../phase-1-frontend/C13-monitoring-settings.md) |
| Tests | F20, F21, all ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C14](../PROMPTS.md#c14) |

## Goal
A polished, consistent prototype the owner can explore alone, with a guided tour explaining how each feature works.

## Why
The point of the frontend-first plan is understanding and feedback before backend work.

## Read first
- All wireframes + Theme studio
- `specs/TESTING.md` (full flow list)

## Scope
- Consistency audit against the theme rules and wireframes (headers, cards, charts, spacing, both themes).
- Loading, empty and error states on every page; window sizes down to 1100×700.
- **Feature tour**: an optional guided overlay (Help → “Take the tour”) that walks through each feature with short explanations and triggers the matching scenario (e.g. shows an approval arriving).
- Accessibility pass (axe + keyboard), visual baselines for key screens, full E2E regression.
- Owner walkthrough: collect feedback as notes in the architecture page or `specs/STATUS.md`, adjust the roadmap, tag `v0.1.0-prototype`.

## Out of scope
- New features (log them as notes / new chunks).

## Deliverables
- Polish fixes
- Feature tour
- Visual baselines
- Feedback notes + roadmap update
- Git tag

## Progress
- [ ] Consistency audit + fixes
- [ ] States everywhere
- [ ] Onboarding first task runs a workspace-agnostic S1 variant (question → approval → file change) on the folder the user picked (owner, 2026-12-01; C05 uses the generic run)
- [ ] Feature tour
- [ ] a11y pass
- [ ] Visual baselines
- [ ] Full regression
- [ ] Owner walkthrough + notes
- [ ] Tag v0.1.0-prototype

## Done when
- [ ] **F20**: visual baselines for 8 key screens × dark/light pass.
- [ ] **F21**: axe reports no serious violations on any route.
- [ ] All E2E flows F00–F21 pass in CI.
- [ ] Owner sign-off recorded in STATUS.md (Milestone M1).

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
