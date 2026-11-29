# C23 · Wire the prototype to the real core (M2)

| | |
|---|---|
| Phase | Phase 2 · Local Core (make it real) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C20](../phase-2-local-core/C20-policy-approvals.md), [C21](../phase-2-local-core/C21-workspace-service.md), [C22](../phase-2-local-core/C22-memory-templates-mcp.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C23](../PROMPTS.md#c23) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
Every screen runs on the real client; the mock stays for tests and demos.

## Scope (draft)
- Swap screen by screen; fix contract gaps.
- E2E on Electron with a record/replay runtime adapter for determinism.
- Owner end-to-end check on a real project.

## Done when (draft)
- [ ] All E2E flows pass on Electron + real core (replay runtime); owner confirms M2.

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
