# C00 · Lock decisions & export DECISIONS.md

| | |
|---|---|
| Phase | Phase 0 · Setup |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Owner (Claude helps) |
| Estimate | 1 session |
| Depends on | nothing |
| Tests | none (no code) |
| Start prompt | [PROMPTS.md → C00](../PROMPTS.md#c00) |

## Goal
Turn the recommended defaults into confirmed decisions, so the build doesn’t rest on guesses.

## Why
`CLAUDE.md` says to ask before building heavily on unconfirmed defaults, and `docs/decisions/DECISIONS.md` still says “Not exported yet”.

## Read first
- `docs/ARCHITECTURE.html`: All decisions, Theme studio, Roadmap & scope board
- `specs/ROADMAP.md` → “Frontend stack (defaults)”

## Scope
- Walk through the decisions that shape the frontend first: Tech stack (`desktop_fw`, `ui_stack`, `repo_tool`, `wf_lib`), every UI & UX decision, the Theme group, `default_perm`, `claude_mode`.
- Confirm or change the **Frontend stack** table in `specs/ROADMAP.md` (router, state, charts, icons, test tools).
- Answer the four open questions on the architecture page (first user, product name, mobile remote timing, cloud runners pricing) as notes.
- Glance at the scope board. The prototype shows v1 screens (workflows, monitoring) on mock data anyway, so MVP vs v1 matters for later phases, not for Phase 1.
- Click **💾 Save for Claude**, save over `docs/decisions/DECISIONS.md`, commit.

## Out of scope
- Legal questions and the Anthropic email (O1).

## Deliverables
- Exported `docs/decisions/DECISIONS.md`
- Confirmed frontend stack table in `specs/ROADMAP.md`

## Progress
- [x] First export saved to DECISIONS.md (29 Nov: 18/39 confirmed, 0 notes, scope board unchanged)
- [x] UI & UX reviewed (14/16 confirmed)
- [ ] Remaining UI defaults: Sidebar header (`ui_sidebar_head`), Approval center (`ui_approvals`)
- [ ] Tech stack confirmed: `desktop_fw`, `ui_stack`, `wf_lib`, `repo_tool` (needed for C01); `local_db`, `cloud_backend` (needed by Phase 2)
- [ ] Theme group confirmed (Phoenix + neon green were asked for in chat; click Confirm on those cards)
- [ ] Product defaults: `platforms`, `bg_mode` (monetization can wait until Phase 5)
- [ ] Open questions answered as notes
- [ ] Frontend stack table confirmed in ROADMAP.md
- [ ] Re-export DECISIONS.md and commit

## Done when
- [x] `DECISIONS.md` is a real export (no “Not exported yet” banner).
- [ ] Frontend-shaping decisions are **Confirmed** (tech stack for C01, theme, remaining UI), or owner notes say otherwise.
- [ ] `specs/STATUS.md` updated.

## Handoff notes
- 2026-11-29 (planning session): owner exported DECISIONS.md with 18/39 confirmed. Confirmed choices that differ from the defaults: **Onboarding = Template-first** and **Agents page = Dense table**; specs C05 and C07 were updated to match. Everything else confirmed matches the defaults. Still Default: 2 product, 6 tech stack, 4 monetization, 2 UI, 7 theme. Next step: confirm the four tech-stack choices C01 depends on, plus the theme group, then re-export.
