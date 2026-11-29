# C02 · Design system & theme engine (`packages/ui`)

| | |
|---|---|
| Phase | Phase 0 · Setup |
| Status | see [STATUS.md](../STATUS.md) |
| Who | Claude |
| Estimate | 2–3 sessions |
| Depends on | [C01](../phase-0-setup/C01-monorepo-scaffold.md) |
| Tests | F02 (part), F20 (gallery baselines) ([TESTING.md](../TESTING.md)) |
| Start prompt | [PROMPTS.md → C02](../PROMPTS.md#c02) |

## Goal
The Phoenix design system as real components, so every screen is consistent and the theme stays switchable (style, light/dark, accent, per-part overrides).

## Why
The owner wants one consistent design in both themes, and wants to change the look without a rebuild.

## Read first
- `docs/ARCHITECTURE.html`: Theme studio, Component library
- `docs/assets/architecture.css`: blocks “v0.3 one design system” and “v0.4 THEME SYSTEM” (source of token values)
- `docs/assets/wireframes.js`: chart kit (`barChart`, `donut`, `areaChart`, `hbars`)
- `DECISIONS.md` → Theme group

## Scope
- `tokens.css`: CSS variables ported from the architecture page: Classic + Phoenix × dark/light; accents (neon, forest, mint, lime, ember, violet, blue, graphite); per-part overrides through attributes on `<html>`: `data-skin`, `data-font`, `data-radius`, `data-fx`, `data-case`, `data-theme`, `data-accent-hue` (green accent → “OK” uses the accent, Read-only turns slate).
- Style presets in one object (like `ORQ.SKINS`): a style sets defaults, each override can replace one part, “From style” = default.
- `ThemeProvider`: applies attributes from settings, follows `prefers-color-scheme` for “Follow system”, computes readable text on the accent, persists via the settings store (mock for now).
- Fonts bundled locally (Inter, Michroma, Space Grotesk, JetBrains Mono). The desktop app must work offline.
- Tailwind preset mapping tokens (surfaces, ink, accent, chart, status, radii).
- Components (shadcn-based, restyled): Button (primary/secondary/ghost/danger/ok; sizes), IconButton (round in Phoenix), Card, PageHeader (icon tile · title · status line · actions), ViewTabs, Tabs, Segmented/PillTabs, StatusChip (running/completed/needs approval/failed/idle/queued/paused), PermissionChip, Chip, FilterChip, Toggle (Phoenix glowing bar), Input/Textarea/Select/Combobox, Avatar/AvatarStack, KpiCard, EmptyState, Drawer/Sheet, Dialog, Toast (sonner), Tooltip, Kbd, LiveDot, Progress, Stepper, CommandPalette shell (cmdk).
- Chart kit (Recharts wrappers) obeying the chart rules: BarChart (single series = accent, hover tooltip), Donut + callouts (status: done grey, failed red, waiting yellow, with icons), AreaChart (completed vs failed), Sparkline, HBarChart, Heatmap, Gauge; legend only for 2+ series; accent never in the same chart as status colors.
- UI Gallery route `/dev/ui`: every component in every state + a theme panel (style, mode, accent, font, corners, effects, case). It is the in-app Theme studio.

## Out of scope
- Page layouts and screens (C04+).

## Deliverables
- `packages/ui`: tokens.css, presets, ThemeProvider, components, charts, fonts
- `/dev/ui` gallery route in the desktop renderer

## Progress
- [ ] tokens.css + presets ported, values checked against the Theme studio token table
- [ ] ThemeProvider + persistence + system mode
- [ ] Fonts bundled
- [ ] Tailwind preset
- [ ] Base components
- [ ] Data components (KpiCard, StatusChip, PermissionChip, AvatarStack…)
- [ ] Chart kit
- [ ] Gallery route with theme panel
- [ ] Unit + a11y + visual tests

## Done when
- [ ] Gallery shows every component; switching style/mode/accent/override restyles everything live.
- [ ] Token values match the Theme studio table (Phoenix + neon, dark and light).
- [ ] Component unit tests (render, states, keyboard) pass; axe finds no serious violations on `/dev/ui`.
- [ ] Visual baselines saved for the gallery: Phoenix dark, Phoenix light, Classic dark.

## Handoff notes
_None yet. Each session adds a dated entry here: what changed, decisions made, gotchas, exact next step._
