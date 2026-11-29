# C19 · Sessions: RuntimeAdapter, Agent SDK adapter, orchestrator, context composer

| | |
|---|---|
| Phase | Phase 2 · Local Core (make it real) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 3 sessions |
| Depends on | [C17](../phase-2-local-core/C17-local-db.md), [C18](../phase-2-local-core/C18-claude-connection.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C19](../PROMPTS.md#c19) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
Real agent runs that stream normalized events into the existing session UI.

## Scope (draft)
- `RuntimeAdapter` + `AgentSdkAdapter` (mode A).
- Orchestrator: concurrency cap + queue, cancel (SIGTERM → SIGKILL), retry, resume.
- Context Composer: agent instructions + CLAUDE.md + memories → `runs/<id>/`.
- Contract tests replaying C15 fixtures.

## Done when (draft)
- [ ] A real task runs on a test folder and streams into the session screen; contract tests pass.

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
