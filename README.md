# Orqivo

A desktop control center for personal AI agents. **You bring your Claude, Orqivo brings the agents:** workspaces, permissions, workflows, memory, monitoring and a template marketplace. It runs on the user's own Claude account, so Orqivo never pays for or proxies model usage.

Status: **planning done, build not started.** The build goes frontend-first: a clickable prototype on mock data, then the real local core, then the free beta. Paid plans come later.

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

The code monorepo (`apps/desktop`, `apps/web`, `apps/api`, `packages/*`) is created in chunk **C01**. See `specs/phase-0-setup/C01-monorepo-scaffold.md`.

## Notes

- Diagrams on the architecture page use Mermaid from a CDN, so the first load needs internet. Everything else works offline.
- Choices and notes on the architecture page are kept in your browser automatically. Export them with "Save for Claude" so they live in the repo.
