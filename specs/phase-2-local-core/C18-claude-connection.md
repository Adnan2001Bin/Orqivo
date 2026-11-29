# C18 · Claude connection (mode A) & runtime manager

| | |
|---|---|
| Phase | Phase 2 · Local Core (make it real) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 1–2 sessions |
| Depends on | [C16](../phase-2-local-core/C16-electron-ipc.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C18](../PROMPTS.md#c18) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
Real API-key connection stored in the OS keychain, runtime detection and self-test.

## Scope (draft)
- Keychain storage (Electron safeStorage or a maintained keytar fork); key only passed to agent processes.
- Verify key, 1-turn self-test, runtime pill real states; Claude Code detection for later.
- Never read, store or proxy Claude.ai credentials (non-negotiable).

## Done when (draft)
- [ ] Onboarding + Settings use the real connection; tests cover keychain + error states.

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
