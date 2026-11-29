# C11 · Integrations & marketplace

| | |
|---|---|
| Phase | Phase 1 · Frontend prototype (mock data) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C07](../phase-1-frontend/C07-agents-builder.md) |
| Tests | F15, F16 ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C11](../PROMPTS.md#c11) |

## Goal
Connect tools (MCP servers) and install ready-made agent teams, always showing what they’re allowed to do.

## Why
Tools and templates are how users get value fast; permission review is how they stay safe.

## Read first
- Wireframes **wf-integrations** (`ui_integrations` = catalog) and **wf-marketplace**

## Scope
- Integrations catalog: cards with auth badge (OAuth2 / API key / Local / Custom), tools + triggers count, Setup / Connected / Built-in pill, used-by count; filters; Providers vs Connections toggle.
- Connect flows (mock): OAuth popup simulation, API key form; custom MCP server form (stdio/HTTP, command, env as keychain reference, Test connection).
- Marketplace: featured teams, agents & workflows grid, categories; install wizard: choose workspace → review agents & permissions → connect required tools → install → agents appear.

## Out of scope
- Real MCP hub and signed templates (C22).

## Deliverables
- Integrations page + connect dialogs
- Marketplace page + install wizard

## Progress
- [ ] Catalog + filters
- [ ] Connect dialogs
- [ ] Custom MCP form
- [ ] Marketplace grid
- [ ] Install wizard
- [ ] Tests

## Done when
- [ ] **F15**: connecting GitHub (mock OAuth) flips it to Connected and makes its tools selectable in the builder.
- [ ] **F16**: installing “Full-Stack Dev Team” creates 4 agents with the permissions shown in review.

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
