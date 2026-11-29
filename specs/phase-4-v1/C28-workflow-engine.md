# C28 · Workflow engine + scheduler (real)

| | |
|---|---|
| Phase | Phase 4 · Free v1.x |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 3 sessions |
| Depends on | [C23](../phase-2-local-core/C23-wire-real-core.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C28](../PROMPTS.md#c28) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
Real DAG executor behind the workflow UI from C12.

## Scope (draft)
- Persisted run state machine, retries with backoff, approval / condition / parallel nodes, templates `{{…}}`.
- Cron schedules while app/tray alive; missed runs policy.

## Done when (draft)
- [ ] F17 passes on the real engine; state machine unit tests.

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
