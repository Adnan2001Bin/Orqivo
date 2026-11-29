# C17 · Local database & event log

| | |
|---|---|
| Phase | Phase 2 · Local Core (make it real) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 1–2 sessions |
| Depends on | [C16](../phase-2-local-core/C16-electron-ipc.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C17](../PROMPTS.md#c17) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
SQLite storage per the data model, with an append-only event log.

## Scope (draft)
- Drizzle + better-sqlite3 (native rebuild for Electron); schema from §11; migrations; app data dir layout from §9.
- Repositories implementing the query side of `OrqivoClient`.
- Event log: typed append-only events feeding UI + audit.

## Done when (draft)
- [ ] Migrations + repository unit tests pass; data survives restart.

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
