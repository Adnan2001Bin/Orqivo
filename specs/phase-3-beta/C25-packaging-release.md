# C25 · Packaging, signing & auto-update

| | |
|---|---|
| Phase | Phase 3 · Free beta launch |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude + Owner |
| Estimate | 2 sessions |
| Depends on | [C23](../phase-2-local-core/C23-wire-real-core.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C25](../PROMPTS.md#c25) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
Signed, notarized installers for Windows + macOS with auto-update.

## Scope (draft)
- electron-builder targets; code signing (owner provides certificates); macOS notarization.
- electron-updater with beta channel; release workflow in CI.

## Done when (draft)
- [ ] Fresh install + update works on both OSes.

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
