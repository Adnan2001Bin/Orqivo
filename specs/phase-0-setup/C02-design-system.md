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
- [x] tokens.css + presets ported, values checked against the Theme studio token table
- [x] ThemeProvider + persistence + system mode
- [x] Fonts bundled
- [x] Tailwind preset
- [x] Base components
- [x] Data components (KpiCard, StatusChip, PermissionChip, AvatarStack…)
- [x] Chart kit
- [x] Gallery route with theme panel
- [x] Unit + a11y + visual tests

## Done when
- [x] Gallery shows every component; switching style/mode/accent/override restyles everything live.
- [x] Token values match the Theme studio table (Phoenix + neon, dark and light).
- [x] Component unit tests (render, states, keyboard) pass; axe finds no serious violations on `/dev/ui`.
- [x] Visual baselines saved for the gallery: Phoenix dark, Phoenix light, Classic dark.

## Handoff notes
### 2026-11-30 · session 1 (branch `c02-design-system`, CI green: run 46296497173)

**What landed**
- `packages/ui/src/theme/`: `tokens.css` (all `--orq-*` tokens; each style block uses `light-dark(LIGHT, DARK)`, so `color-scheme` picks the mode), `palette.ts` (literal mirror of the Theme studio table), `presets.ts` (`SKINS`, `ACCENTS`, `DEFAULT_THEME`, `resolveTheme`, `normalizeTheme`, `themeAttributes`), `color.ts` (readable text on the accent, green-hue test, WCAG contrast), `ThemeProvider` (+ `applyTheme`, `createLocalThemeStore`, `useTheme`), `ThemePanel`, `preset.css` (Tailwind 4 `@theme` mapping + `font-display`, `caps`, `sheen`, `dot-grid`, `glow-*` utilities), `fonts.css` (@fontsource, bundled), `components.css` (toggle per style, glow bits).
- Components (`src/components/`) and chart kit (`src/charts/`), all exported from `@orqivo/ui`. Apps load styles with `@import '@orqivo/ui/styles.css'` after `@import 'tailwindcss'`.
- Desktop: `ThemeProvider` + `TooltipProvider` + `Toaster` in `App.tsx`; `main.tsx` applies the saved theme before the first render (no flash); `/dev/ui` gallery (`src/renderer/src/dev/UiGallery.tsx`, `TokenTable.tsx`).
- Tests: 65 unit/component tests in `packages/ui` (theme engine, tokens.css ↔ palette, WCAG checks, components incl. keyboard, chart rules). E2E `F02-theme.spec.ts` (defaults, live restyle + persist + reset, axe × 3 themes, no console errors). Visual `visual/F20-gallery.spec.ts` (3 baselines).
- CI: the visual project runs with `--update-snapshots=missing`; a missing baseline is uploaded as artifact `visual-baselines` and the job fails until it's committed (see TESTING.md).

**Decisions (owner please confirm)**
- **Phoenix light muted text `#6a6863` → `#696762`.** The original measured 4.498:1 on the app background (AA needs 4.5), and every page-header status line sits there. One step darker per channel gives 4.57:1. Also changed in `docs/assets/architecture.css` so the Theme studio table stays the source.
- **Derived text tokens `--orq-*-ink`** (status colors mixed 80% toward the text color; the accent 50% toward near-black in light, 80% toward the text in dark). Chip and label text uses them so it passes AA on tinted backgrounds. The palette colors themselves are unchanged (dots, charts, bars).
- Two agent avatar colors darkened for white initials (AA): `#0e9384 → #0b7f71`, `#c4612a → #b3561f`. They aren't in the Theme studio table.
- Lime is **not** treated as green (hue 74°; the page's cut-off is 75°), same as the architecture page, so OK keeps its own green with a lime accent.
- Button variants: `primary`, `secondary`, `ghost`, `danger` (outline, as in the wireframes), `ok`, plus `stop` (solid, for Stop all and destructive confirms).
- Charts: Recharts for Bar/Area; plain SVG/HTML for Donut, Sparkline, HBar (rich labels with avatars), Heatmap, Gauge. `assertChartTones` throws in dev/tests if the accent shares a chart with status colors. `Cell` is deprecated in Recharts 3 and isn't used.
- Theme settings persist to localStorage (`orqivo.theme`) through a `ThemeStore` interface; C04 swaps in a store backed by the `OrqivoClient` settings (C03).

**Gotchas**
- pnpm 11 enforces a minimum release age, so recharts is pinned to 3.11.2 (3.11.3 was a day old). Don't add `minimumReleaseAgeExclude`.
- `packages/ui` has `"sideEffects": ["*.css"]`; without it the barrel import pulled Recharts into the entry chunk (2.5 MB).
- Vitest empties CSS imports; `vitest.config.ts` includes `tokens.css` so the `?raw` import in `tokens.test.ts` works.
- Radix Tabs: every trigger's panel must exist, so `ViewTabs` takes its `TabsContent` panels as children (axe `aria-valid-attr-value`).
- Michroma draws `%` in a stylised way (see the donut callouts). That's the font, not a bug.

**Playwriter pass (owner's request, 2026-11-30)**: drove `/dev/ui` in the owner's Brave through Playwriter (no fresh browser). 15 theme checks (each style × mode, overrides, custom hex, persistence, reset, follow system) and 23 component checks (dialog focus + Esc, sheet, palette keyboard search, toast, select/combobox by keyboard, toggle Space, segmented, tab arrows, filter chip, tooltip on focus, chart hover) all pass, no console errors. Found and fixed: token table read colors via canvas, which Brave adds noise to (now `cssColorToHex`, exact); Segmented stretched in the panel (now `w-fit`). Baselines refreshed. Owner's saved theme restored afterwards. Note: an off-screen browser window gets frames slowly, so CSS transitions/media-query events lag there; poll, don't read once.

**2026-11-30 · closed**: owner approved the gallery and the `#696762` change and asked to merge. C02 ✅, merged into `main`. Next chunk is C03 (owner will say when).

**Next step (done)**
Owner review: `pnpm dev`, open http://localhost:5173/dev/ui and try the theme panel (or look at the three PNGs in `apps/desktop/e2e/visual/F20-gallery.spec.ts-snapshots/`). Confirm the `#696762` change, then merge `c02-design-system` into `main`. After that: C03 (mock backend), then C04.
