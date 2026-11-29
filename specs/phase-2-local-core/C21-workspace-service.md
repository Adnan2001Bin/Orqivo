# C21 · Workspace service: folders, access, git checkpoints, diffs

| | |
|---|---|
| Phase | Phase 2 · Local Core (make it real) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C17](../phase-2-local-core/C17-local-db.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C21](../PROMPTS.md#c21) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
Real folders with access scopes, git checkpoint before writes, diff and revert.

## Scope (draft)
- Folder add/remove, access scopes, watcher.
- Git checkpoint before write tasks; per-file diff + revert; commit helper.
- Monaco diff in the changes panel.

## Done when (draft)
- [ ] Revert restores files exactly (tests on temp repos).

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
