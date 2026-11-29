# C32 · Mode C: own Claude Code sign-in (gated)

| | |
|---|---|
| Phase | Phase 4 · Free v1.x |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C19](../phase-2-local-core/C19-sessions-runtime.md), [O1](../owner/O1-legal-anthropic.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C32](../PROMPTS.md#c32) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
Optional ClaudeCliAdapter driving the user’s own, unmodified Claude Code login, behind a feature flag.

## Scope (draft)
- Only after O1 (legal / Anthropic) says yes.
- Never read the login; never set ANTHROPIC_API_KEY in this mode; no `--bare`.

## Done when (draft)
- [ ] Legal OK recorded; adapter passes contract tests; flag off by default.

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
