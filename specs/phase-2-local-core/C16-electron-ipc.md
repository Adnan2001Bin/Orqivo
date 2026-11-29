# C16 · Electron shell hardening & typed IPC bridge

| | |
|---|---|
| Phase | Phase 2 · Local Core (make it real) |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C14](../phase-1-frontend/C14-prototype-review.md), [C15](../phase-2-local-core/C15-spike-agent-sdk.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C16](../PROMPTS.md#c16) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
Run the prototype inside a hardened Electron app, with `window.orqivo` implementing `OrqivoClient` over validated IPC.

## Scope (draft)
- contextIsolation, sandboxed renderer, strict CSP, no Node in UI.
- Preload bridge = `OrqivoClient`; zod validation on both sides; event channel.
- Client switch: mock | real (env/dev panel); tray + window state (`bg_mode` = tray).
- Playwright Electron E2E harness.

## Done when (draft)
- [ ] Prototype runs in Electron on the mock client through IPC.
- [ ] Electron E2E smoke passes in CI.

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
