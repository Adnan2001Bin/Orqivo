# Orqivo

A desktop control center for personal AI agents. **You bring your Claude, Orqivo brings the agents:** workspaces, permissions, workflows, memory, monitoring and a template marketplace. It runs on the user's own Claude account, so Orqivo never pays for or proxies model usage.

Status: **Phase 0 · Setup.** The monorepo is scaffolded (C01). The build goes frontend-first: a clickable prototype on mock data, then the real local core, then the free beta. Paid plans come later.

## Start here

- **Architecture, wireframes, decisions, theme:** open [`docs/ARCHITECTURE.html`](docs/ARCHITECTURE.html) in Chrome or Edge. Click **💾 Save for Claude** and save as `docs/decisions/DECISIONS.md` so Claude follows your choices and notes.
- **What's done / what's next:** [`specs/STATUS.md`](specs/STATUS.md)
- **Build plan:** [`specs/ROADMAP.md`](specs/ROADMAP.md) · testing: [`specs/TESTING.md`](specs/TESTING.md)
- **Starting a new Claude session:** copy a prompt from [`specs/PROMPTS.md`](specs/PROMPTS.md). "Resume" works any time.

## Folder structure

```
Orqivo/
├── README.md                     this file
├── CLAUDE.md                     instructions Claude follows in this repo
├── apps/
│   └── desktop/                  Electron app (electron-vite): src/main, src/preload, src/renderer
├── packages/
│   ├── ui/                       design system (tokens, theme engine, components; C02)
│   ├── shared/                   OrqivoClient contract, schemas, shared types (C03)
│   └── mock/                     MockClient + scenario engine for the prototype (C03)
├── scripts/                      repo guardrail tests (node:test)
├── .github/workflows/ci.yml      CI: lint, format, typecheck, unit, build, E2E
├── specs/                        plan + tracking (read STATUS.md first)
│   ├── STATUS.md                 tracker: snapshot, chunk statuses, tests, session log
│   ├── ROADMAP.md                build order, phases, frontend stack, milestones
│   ├── TESTING.md                test strategy + E2E flow tracker
│   ├── PROMPTS.md                session starter prompts (resume, per chunk, wrap up)
│   ├── README.md                 session protocol
│   ├── _TEMPLATE.md              template for new chunk specs
│   ├── phase-0-setup/ … phase-5-paid/   one spec per chunk (C00–C36)
│   └── owner/                    owner-only tasks (O1–O3)
└── docs/
    ├── ARCHITECTURE.html         architecture + wireframes + decisions + theme studio (open this)
    ├── assets/                   page styles, data (decisions, features, pages), wireframe renderer, app logic
    ├── decisions/DECISIONS.md    exported choices + notes (Claude reads this)
    └── references/               15 reference screenshots + what each is used for
```

`apps/web` (website), `apps/api` (Supabase functions) and the Phase 2 packages (`core`, `runtime`, `db`, `entitlements`, `templates`, `mcp-servers`) are added by later chunks.

## Develop

Prerequisites: Node 26 (see `.nvmrc`) and pnpm 11 (`packageManager` in `package.json`).

```bash
pnpm install          # install everything (also downloads the Electron binary)
pnpm dev              # renderer in your browser on mock data: http://localhost:5173
pnpm dev:electron     # the same renderer in an Electron window
pnpm lint             # ESLint, all packages
pnpm format:check     # Prettier (pnpm format to fix)
pnpm typecheck        # tsc, all packages
pnpm test             # Vitest unit + component tests, then the repo guardrails in scripts/
pnpm test:e2e         # Playwright E2E + axe against the dev server (needs: pnpm --filter @orqivo/desktop exec playwright install chromium)
pnpm test:visual      # Playwright screenshot comparisons
pnpm build            # electron-vite build of main, preload and renderer into apps/desktop/out
```

Turborepo runs each command across the workspace. Every dependency is pinned to an exact version, and `pnpm test` fails if one isn't. CI (`.github/workflows/ci.yml`) runs lint, format, typecheck, unit, build and E2E on every push and pull request. On the owner's Windows machine, E2E runs in CI only.

Screens talk only to `OrqivoClient` from `@orqivo/shared`. In Phase 1 that is the mock client in `@orqivo/mock`. See `specs/ROADMAP.md`.

## Notes

- Diagrams on the architecture page use Mermaid from a CDN, so the first load needs internet. Everything else works offline.
- Choices and notes on the architecture page are kept in your browser automatically. Export them with "Save for Claude" so they live in the repo.
