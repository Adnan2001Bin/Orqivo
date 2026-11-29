# C20 · Policy engine, approvals, audit & Stop all (real)

| | |
|---|---|
| Phase | Phase 2 · Local Core (make it real) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2–3 sessions |
| Depends on | [C19](../phase-2-local-core/C19-sessions-runtime.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C20](../PROMPTS.md#c20) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
Enforce permission levels, folder access, protected paths and command policy on every tool call.

## Scope (draft)
- Compile level + access + policy → rules; answer runtime permission requests (allow / deny / ask).
- Approval service: queue, timeouts, always-allow rules, notifications.
- Audit log; Stop all kills sessions and pauses schedules.
- Table-driven security tests (protected paths, denylist, outside-workspace, injection cases).

## Done when (draft)
- [ ] Security test table passes; F09/F11/F12 pass against the real core.

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
