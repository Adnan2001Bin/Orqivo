# Orqivo: instructions for Claude

Orqivo is a desktop control center for personal AI agents powered by the user's own Claude (bring-your-own-Claude). Status: planning; no app code yet.

## Before any work

1. Read `docs/decisions/DECISIONS.md`. It holds the owner's decisions, feature scope and notes, exported from `docs/ARCHITECTURE.html`.
   - **Confirmed** decisions are final. **Default** ones are recommendations the owner hasn't confirmed, so ask before building heavily on them.
   - Follow every **open** note. Done notes are history.
   - Options marked *(owner's own option)* override the listed ones.
2. The architecture page is `docs/ARCHITECTURE.html`. Its data (decisions, options, features, wireframe pages) lives in `docs/assets/data.js`. Wireframes are in `docs/assets/wireframes.js`.

## When the owner asks to apply decisions/notes

- Update the architecture page to match: edit `data.js` (options, recommendations, features, page annotations), `wireframes.js` (screens) or `ARCHITECTURE.html` (architecture prose/diagrams).
- Keep decision and feature **ids stable**. The owner's saved choices and notes reference them.
- After handling a note, tell the owner which notes are done so they can tick them in the page.

## Non-negotiables (from Anthropic's terms, verified 2026-11-29; recheck before shipping)

- Never collect, store, proxy or log Claude.ai credentials or session tokens. Never modify the Claude Code binary.
- Default connection = the user's own Anthropic API key (or Bedrock/Vertex/Foundry). Driving the user's own Claude Code subscription sign-in is a gated, legally unconfirmed mode.
- Safety features (permissions, approvals, Stop all, protected paths, audit log) are never paywalled.

## Layout

- `docs/references/ui-inspiration/`: the owner's reference screenshots (see `docs/references/README.md`).
- Planned monorepo (not created yet): `apps/desktop` (Electron), `apps/web` (Next.js), `apps/api` (Supabase functions), `packages/{core,runtime,mcp-servers,db,entitlements,templates,ui,shared}`.
