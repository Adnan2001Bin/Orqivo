# Orqivo

A desktop control center for personal AI agents. **You bring your Claude, Orqivo brings the agents:** workspaces, permissions, workflows, memory, monitoring and a template marketplace. It runs on the user's own Claude account, so Orqivo never pays for or proxies model usage.

Status: **planning**. No app code yet. It starts free (beta) and will add paid plans later.

## Start here

Open **[`docs/ARCHITECTURE.html`](docs/ARCHITECTURE.html)** in Chrome or Edge (double-click it). It contains:

- System architecture, process model, Claude connection modes (with Anthropic policy notes), execution flow, permissions, workflow engine, memory, data model, free→paid design, tech stack, repo layout, roadmap and risks
- Lo-fi wireframes for every screen; they redraw when you change a UI decision
- Decision cards with recommended options, plus "+ My own option"
- A feature scope board (MVP / Free v1.x / Paid / Backlog / Cut)
- Notes on any section

Click **💾 Save for Claude** and save as `docs/decisions/DECISIONS.md`. Claude reads that file and follows your choices and open notes.

## Folder structure

```
Orqivo/
├── README.md                     this file
├── CLAUDE.md                     instructions Claude follows in this repo
└── docs/
    ├── ARCHITECTURE.html         architecture + wireframes + decisions + notes (open this)
    ├── assets/
    │   ├── architecture.css      styles (doc + wireframe kit)
    │   ├── data.js               decisions, options, features, wireframe page list ← edit to extend
    │   ├── wireframes.js         wireframe renderer
    │   └── app.js                state, notes, export/import, diagrams
    ├── decisions/
    │   └── DECISIONS.md          exported choices + notes (Claude reads this)
    └── references/
        ├── README.md             what each screenshot is used for
        └── ui-inspiration/       8 reference screenshots (renamed)
```

The proposed code monorepo (`apps/desktop`, `apps/web`, `apps/api`, `packages/*`) is described in the architecture page under "Repository structure". It will be created when coding starts.

## Notes

- Diagrams use Mermaid from a CDN, so the first load needs internet. Everything else works offline.
- Choices and notes are kept in your browser automatically. Export them with "Save for Claude" so they live in the repo.
