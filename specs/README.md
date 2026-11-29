# specs/: plan, specs & tracking

This folder tells any session (human or Claude) **what is done, what is in progress and what to do next**.

| File | What it is |
|---|---|
| [STATUS.md](STATUS.md) | **The tracker. Read it first.** Snapshot, every chunk’s status, test summary, blockers, session log. |
| [ROADMAP.md](ROADMAP.md) | Build order: principles, frontend stack, phases, chunks, dependencies, milestones. |
| [TESTING.md](TESTING.md) | Test strategy, commands, conventions and the E2E flow tracker. |
| [PROMPTS.md](PROMPTS.md) | Copy-paste prompts to start a new session (resume, per chunk, wrap up). |
| `phase-*/Cxx-*.md` | One spec per chunk: goal, scope, Progress checklist, Done when, Handoff notes. |
| `owner/Ox-*.md` | Tasks only the owner can do (legal, name, interviews). |
| [_TEMPLATE.md](_TEMPLATE.md) | Template for new chunk specs. |

Product decisions live elsewhere: `docs/ARCHITECTURE.html` (architecture, wireframes, decisions, theme) and `docs/decisions/DECISIONS.md` (the owner’s exported choices and notes).

## Session protocol

**Start**
1. Read `specs/STATUS.md` (Snapshot + Session log), then the spec of the chunk you’ll work on.
2. Read `docs/decisions/DECISIONS.md` and whatever the spec lists under “Read first”.
3. Check the chunk’s dependencies are ✅. If not, stop and say so.
4. Set the chunk to 🟨 **In progress** in STATUS.md (row + Snapshot).

**During**
- Work through the spec’s **Progress** list in order; tick items as they land.
- Keep scope to the chunk. New ideas become notes in the Session log or new chunks (see “Changing the plan”).
- Write the tests listed in **Done when** as you go, not at the end.

**Stop (always, even mid-chunk)**
1. Tick finished Progress items; add a dated **Handoff note** in the spec: what changed, decisions, gotchas, the exact next step.
2. Update `STATUS.md`: row (status, date, next action), Snapshot, Test summary, and one **Session log** line.
3. Update `TESTING.md` if flows changed status.
4. Run the tests and report results honestly (failures included).
5. Commit as `<chunk id>: <summary>`. Push only when the owner says so.

**Done** means every “Done when” item is true **and** its tests pass in CI. If owner review is needed, use 🔁 until the owner confirms.

## Status legend

⬜ Todo · 👉 Next · 🟨 In progress · 🔁 Needs owner review · ✅ Done · ⛔ Blocked

## Changing the plan

- Edit `ROADMAP.md` and `STATUS.md` together, plus the affected specs.
- **Never renumber chunk IDs.** Add new ones (`C12a`, or the next free number) so history and commits stay readable.
- Specs for Phase 2+ are **outlines**: expand them (scope, Progress, Done when, tests) with the owner right before starting them.

## Working with the crew skill

If a chunk is built with the crew skill, crew’s own `.crew/STATUS.md` tracks its worker runs inside that chunk. **`specs/STATUS.md` stays the project-level source of truth.** Copy the outcome back here at the end of the session.
