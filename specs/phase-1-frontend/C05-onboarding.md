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
- [ ] Step routing + progress indicator (“Step 3 of 4”)
- [ ] Account step (mock)
- [ ] Connect Claude step + inline system check (rules respected)
- [ ] Goal cards + team preview panel
- [ ] Folder picker mock + permissions review
- [ ] Install team & start → first task → session
- [ ] First-run empty states
- [ ] Tests

## Done when
- [ ] **F04**: E2E picks “Build software”, installs the Full-Stack Dev Team into a folder and lands in a running session.
- [ ] An invalid key shows an inline error; the team preview changes with the chosen goal; permissions default to Read-only.
- [ ] No screen asks for a Claude.ai email or password.

## Handoff notes
- 2026-11-29 (planning): rewritten for the confirmed Template-first onboarding (was a 7-step wizard).
