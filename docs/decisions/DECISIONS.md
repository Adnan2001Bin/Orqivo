# Orqivo: Decisions & Notes

> Exported 11/29/2026, 11:19:45 PM from `docs/ARCHITECTURE.html` (doc v0.4).
> **For Claude:** read this before any Orqivo work. **Confirmed** = the owner chose it, treat as final.
> **Default** = Claude’s recommendation that the owner has not confirmed yet (tentative, ask before betting big on it).
> Follow every **open** note. Done notes are history. Custom options marked *(owner’s own option)* override the listed ones.

## Decisions (35/39 confirmed)

### Product & Claude connection

| Decision | Choice | Status |
|---|---|---|
| How users connect their Claude | API key first + optional Claude Code sign-in | Confirmed |
| Launch platforms | Windows + macOS | Confirmed |
| Background running | Tray app (keeps running when window closes) | Confirmed |
| Default permission for new agents | Read-only | Confirmed |
| Product telemetry | Opt-in, anonymous counts | Confirmed |

### Tech stack

| Decision | Choice | Status |
|---|---|---|
| Desktop framework | Electron | Confirmed |
| UI stack | React + TypeScript + Tailwind + shadcn/ui | Confirmed |
| Local database | SQLite + Drizzle ORM | Confirmed |
| Cloud backend (thin) | Supabase | Confirmed |
| Workflow canvas library | React Flow (xyflow) | Confirmed |
| Memory storage & search | Markdown files + SQLite FTS5 | Confirmed |
| Repository setup | pnpm workspaces + Turborepo monorepo | Confirmed |

### Monetization (later)

| Decision | Choice | Status |
|---|---|---|
| Business model once paid | Freemium: Free / Pro / Team | Default |
| Billing provider (Phase 3) | Paddle (merchant of record) | Default |
| Reward for free-beta users | Founding member: 50% off for life | Default |
| Pro price hypothesis | $15 / month | Default |

### UI & UX

| Decision | Choice | Status |
|---|---|---|
| Sidebar header | Top of the sidebar | Confirmed |
| Main navigation | Labeled sidebar | Confirmed |
| Home screen focus | Control center | Confirmed |
| Onboarding style | Template-first | Confirmed |
| Agents page layout | Dense table | Confirmed |
| Agent builder | Tabs + live test panel | Confirmed |
| Agent session layout | 3-pane | Confirmed |
| Session list cards | Rich cards (Kiro Crew) | Confirmed |
| Agent output view | Structured chat | Confirmed |
| Workflow builder style | Free canvas (n8n style) | Confirmed |
| Approvals or unified Inbox | Unified Inbox | Confirmed |
| Approval center | Inbox list + detail | Confirmed |
| Integrations page | Catalog cards (AKAIA) | Confirmed |
| Workspaces page layout | Preview cards (Untitled UI) | Confirmed |
| Tasks list style | Grouped by status (Linear) | Confirmed |
| Monitoring style | Analytics dashboard (turbo) | Confirmed |

### Theme

| Decision | Choice | Status |
|---|---|---|
| Visual style | Phoenix | Confirmed |
| Display font | From style | Confirmed |
| Corners | From style | Confirmed |
| Effects | From style | Confirmed |
| Heading case | From style | Confirmed |
| App theme | Follow system | Confirmed |
| Accent color | Neon green | Confirmed |

## Feature scope

Phases: MVP = free beta · Free v1.x · Paid tier (Phase 3) · Backlog · Cut

### Agent management

| Feature | Phase |
|---|---|
| Create / edit / delete agents | MVP (free beta) |
| Start from first-party templates | MVP (free beta) |
| Teams / groups of agents | Free v1.x |
| Duplicate, import & export agents | Free v1.x |
| Share agents with teammates | Paid tier |

### Workspaces

| Feature | Phase |
|---|---|
| Connect local folders as workspaces | MVP (free beta) |
| Folder-level access (read / write / none) | MVP (free beta) |
| Workspace instructions (CLAUDE.md) | MVP (free beta) |
| Git checkpoint before writes + one-click revert | MVP (free beta) |
| Linked pull request & CI checks in the session panel | Free v1.x |
| Multi-folder workspaces | Free v1.x |
| Shared team workspaces | Paid tier |

### Agent execution

| Feature | Phase |
|---|---|
| Task chat with live streaming & tool calls | MVP (free beta) |
| Plan / checklist view | MVP (free beta) |
| Cancel, retry, resume session | MVP (free beta) |
| Parallel sessions (limit configurable) | MVP (free beta) |
| Output preview (report, files, diff) | MVP (free beta) |
| Raw terminal view | Free v1.x |
| Agent questions as pick-an-option cards | MVP (free beta) |
| Follow-up suggestions above the composer | Free v1.x |
| Composer: /commands, @file mentions, $skills | Free v1.x |

### Integrations (MCP)

| Feature | Phase |
|---|---|
| Filesystem + terminal (built-in) | MVP (free beta) |
| GitHub | MVP (free beta) |
| Browser (Playwright MCP) | Free v1.x |
| Google Drive / Gmail / Calendar | Free v1.x |
| Slack / Notion | Free v1.x |
| PostgreSQL | Free v1.x |
| Install custom / third-party MCP servers | Free v1.x |
| Several accounts per integration (Providers vs Connections) | Free v1.x |

### Workflows

| Feature | Phase |
|---|---|
| Manual-trigger workflows | Free v1.x |
| Scheduled workflows (local) | Free v1.x |
| Visual builder | Free v1.x |
| Human approval steps | Free v1.x |
| Conditions & branches | Free v1.x |
| Event triggers (webhook, GitHub, email) | Paid tier |
| Cloud runners: 24/7 without your PC (API key) | Paid tier |
| Unlimited active schedules | Paid tier |

### Memory & knowledge

| Feature | Phase |
|---|---|
| Global / workspace / agent memory | MVP (free beta) |
| Agent memory suggestions (approve to save) | Free v1.x |
| Knowledge documents upload & index | Free v1.x |
| Semantic (vector) search | Backlog |
| Encrypted cloud sync across devices | Paid tier |

### Monitoring

| Feature | Phase |
|---|---|
| Activity log per task | MVP (free beta) |
| Dashboard KPIs & charts | Free v1.x |
| Tool usage analytics | Free v1.x |
| Live activity feed | Free v1.x |
| Custom dashboard charts (“Add chart”, view tabs) | Free v1.x |
| History beyond 30 days | Paid tier |
| Scheduled / exported reports | Paid tier |

### Security & control

| Feature | Phase |
|---|---|
| 3 permission levels | MVP (free beta) |
| Approval center / unified Inbox | MVP (free beta) |
| Stop-all kill switch | MVP (free beta) |
| Protected paths & command policy | MVP (free beta) |
| Local audit log | MVP (free beta) |
| Team audit log, roles & SSO | Paid tier |

### Marketplace

| Feature | Phase |
|---|---|
| First-party templates & agent teams | MVP (free beta) |
| Install wizard (review perms & tools) | MVP (free beta) |
| Community templates | Free v1.x |
| Premium templates | Paid tier |
| Creator payouts / revenue share | Backlog |

### Platform

| Feature | Phase |
|---|---|
| Account, devices, auto-update | MVP (free beta) |
| Themes: style presets (Phoenix, Classic) + light & dark, from one token set | MVP (free beta) |
| Web account dashboard | Free v1.x |
| Mobile remote (approve & monitor) | Paid tier |
| Run targets: other devices & cloud runners (title-bar tabs) | Paid tier |
| Public API / CLI | Backlog |

## Open notes (0): follow these

_None._

## Done notes (0)

_None._

---

<!-- Machine-readable state below: used by the page’s Import button. Do not edit by hand. -->

```json
{
 "v": 1,
 "decisions": {
  "claude_mode": "key_first",
  "ui_onboarding": "template",
  "ui_home": "control",
  "ui_agents": "table",
  "ui_builder": "tabs",
  "default_perm": "readonly",
  "ui_session": "three",
  "ui_output": "chat",
  "ui_session_list": "rich",
  "ui_workspaces": "cards",
  "ui_tasks": "grouped",
  "ui_workflow": "canvas",
  "ui_inbox": "inbox",
  "ui_integrations": "catalog",
  "memory_store": "md_fts",
  "ui_monitoring": "dashboard",
  "telemetry": "optin",
  "ui_nav": "sidebar",
  "platforms": "win_mac",
  "bg_mode": "tray",
  "desktop_fw": "electron",
  "ui_stack": "react",
  "local_db": "sqlite",
  "cloud_backend": "supabase",
  "wf_lib": "reactflow",
  "repo_tool": "turbo",
  "ui_sidebar_head": "switcher",
  "ui_approvals": "split",
  "ui_skin": "phoenix",
  "theme_font": "auto",
  "theme_radius": "auto",
  "theme_effects": "auto",
  "theme_case": "auto",
  "ui_theme": "system",
  "brand_accent": "neon"
 },
 "confirmed": {
  "claude_mode": true,
  "ui_onboarding": true,
  "ui_home": true,
  "ui_agents": true,
  "ui_builder": true,
  "default_perm": true,
  "ui_session": true,
  "ui_output": true,
  "ui_session_list": true,
  "ui_workspaces": true,
  "ui_tasks": true,
  "ui_workflow": true,
  "ui_inbox": true,
  "ui_integrations": true,
  "memory_store": true,
  "ui_monitoring": true,
  "telemetry": true,
  "ui_nav": true,
  "platforms": true,
  "bg_mode": true,
  "desktop_fw": true,
  "ui_stack": true,
  "local_db": true,
  "cloud_backend": true,
  "wf_lib": true,
  "repo_tool": true,
  "ui_sidebar_head": true,
  "ui_approvals": true,
  "ui_skin": true,
  "theme_font": true,
  "theme_radius": true,
  "theme_effects": true,
  "theme_case": true,
  "ui_theme": true,
  "brand_accent": true
 },
 "custom": {},
 "scope": {},
 "notes": []
}
```
