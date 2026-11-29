# C24 · Accounts, entitlements & thin cloud (Supabase)

| | |
|---|---|
| Phase | Phase 3 · Free beta launch |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2 sessions |
| Depends on | [C23](../phase-2-local-core/C23-wire-real-core.md) |
| Tests | define when expanding |
| Start prompt | [PROMPTS.md → C24](../PROMPTS.md#c24) |

> **Outline.** Expand this spec (scope, Progress list, Done when, tests) with the owner before building. Phase 1 learnings will change it.

## Goal
Accounts with plan `free_beta` + cohort `founding`, signed entitlement token, `can(feature)` everywhere.

## Scope (draft)
- Supabase auth (magic link), devices, plans + plan_features.
- Signed token with 14-day offline grace; local usage counters; Gate uses real entitlements.
- Pro waitlist; opt-in telemetry (PostHog) + crash reports (Sentry).

## Done when (draft)
- [ ] Sign-in works offline-tolerant; `can()` unit tests; telemetry off by default.

## Progress
_Filled in when the spec is expanded._

## Handoff notes
_None yet._
