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
- [x] Remaining UI defaults: Sidebar header (`ui_sidebar_head`), Approval center (`ui_approvals`)
- [x] Tech stack confirmed: `desktop_fw`, `ui_stack`, `wf_lib`, `repo_tool` (needed for C01); `local_db`, `cloud_backend` (needed by Phase 2)
- [x] Theme group confirmed: Phoenix, neon green, follow system, all four parts “From style”
- [x] Product defaults: `platforms`, `bg_mode` (monetization stays Default until Phase 5)
- [ ] Open questions answered as notes → **carried over**, not needed for Phase 1 (first user, product name, mobile remote timing, cloud runners pricing). Answer any time as notes in the page.
- [x] Frontend stack table confirmed in ROADMAP.md (router = TanStack Router)
- [x] Re-export DECISIONS.md (35/39) and commit

## Done when
- [x] `DECISIONS.md` is a real export (no “Not exported yet” banner).
- [x] Frontend-shaping decisions are **Confirmed** (tech stack for C01, theme, remaining UI), or owner notes say otherwise.
- [x] `specs/STATUS.md` updated.

## Owner answers (2026-11-29)
All 17 remaining non-monetization decisions were confirmed **as recommended**. None changed.

| Group | Decision id | Confirmed choice |
|---|---|---|
| Tech stack (C01) | `desktop_fw` | Electron |
| | `ui_stack` | React + TypeScript + Tailwind + shadcn/ui |
| | `wf_lib` | React Flow (xyflow) |
| | `repo_tool` | pnpm workspaces + Turborepo monorepo |
| Tech stack (Phase 2) | `local_db` | SQLite + Drizzle ORM |
| | `cloud_backend` | Supabase |
| Theme | `ui_skin` | Phoenix |
| | `brand_accent` | Neon green (#3ddc84) |
| | `ui_theme` | Follow system (light + dark both ship) |
| | `theme_font`, `theme_radius`, `theme_effects`, `theme_case` | From style (Phoenix: Michroma display type, rounded cards + pill controls, glow & texture, UPPERCASE headings) |
| UI & UX | `ui_sidebar_head` | Top of the sidebar |
| | `ui_approvals` | Inbox list + detail |
| Product | `platforms` | Windows + macOS |
| | `bg_mode` | Tray app |
| Frontend stack table | Routing | TanStack Router |
| | State | TanStack Query + Zustand |
| | Charts | Recharts |
| | Everything else | Confirmed as listed in ROADMAP.md |

Still Default (by design, decide in Phase 5): `money_model`, `billing`, `founding`, `pro_price`.

## Handoff notes
- 2026-11-29 (planning session): owner exported DECISIONS.md with 18/39 confirmed. Confirmed choices that differ from the defaults: **Onboarding = Template-first** and **Agents page = Dense table**; specs C05 and C07 were updated to match. Everything else confirmed matches the defaults. Still Default: 2 product, 6 tech stack, 4 monetization, 2 UI, 7 theme. Next step: confirm the four tech-stack choices C01 depends on, plus the theme group, then re-export.
- 2026-11-29 (C00 session): owner confirmed every remaining non-monetization decision as recommended (table above) and the whole Frontend stack table, with **TanStack Router** as the router. ROADMAP.md's table is now marked confirmed, and C01's spec names TanStack Router. DECISIONS.md was regenerated with the page's own `toMarkdown()` (from `docs/assets/app.js`) plus the 17 confirmations, so it's identical in format to a “Save for Claude” export: **35/39 confirmed**, feature scope unchanged, 0 notes. **Gotcha:** the owner's browser still has the old 18/39 state. Before the next “Save for Claude”, click **Import** in the page and pick `docs/decisions/DECISIONS.md` (or click Confirm on the 17 cards). Otherwise the export overwrites the file with 18/39. Open questions are carried over and don't block Phase 1. C00 is done. Next: C01.
