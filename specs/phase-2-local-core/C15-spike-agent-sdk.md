# C15 · Spike: Agent SDK runtime + permission round-trip

| | |
|---|---|
| Phase | Phase 2 · Local Core (make it real) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 1 session |
| Depends on | [C03](../phase-0-setup/C03-mock-backend.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C15](../PROMPTS.md#c15) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
Verify the real Claude Agent SDK behaviour before building on it, and record real event fixtures.

## Scope (draft)
- Throwaway script in `spikes/agent-sdk/` using the user’s API key from an env var (never committed).
- Verify from current docs: query options, streaming message types, permission callback / PreToolUse hooks (allow / deny / ask), cancel, resume by session id, MCP config, cwd + extra dirs.
- Record real event streams as fixtures; map them to the `TaskEvent` contract in `packages/shared` and list any changes needed.

## Done when (draft)
- [ ] Findings + contract diff written into this spec.
- [ ] Fixtures committed under `packages/shared/fixtures/` (no secrets).

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
