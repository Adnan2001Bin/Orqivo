// The literal colors of each style, as [light, dark]. Mirrors tokens.css (tokens.test.ts checks
// they match) and the Theme studio table in docs/ARCHITECTURE.html. The gallery's token table reads it.
import type { Skin } from './presets';

export type PaletteToken =
  | 'bg'
  | 'surface'
  | 'surface-2'
  | 'chrome'
  | 'line'
  | 'bar'
  | 'ink'
  | 'ink-2'
  | 'ok'
  | 'warn'
  | 'bad'
  | 'info'
  | 'teal'
  | 'pink';

export type Pair = readonly [light: string, dark: string];

export const PALETTE: Record<Skin, Record<PaletteToken, Pair>> = {
  phoenix: {
    bg: ['#e8e7e3', '#0e0f11'],
    surface: ['#fbfaf8', '#18191c'],
    'surface-2': ['#f1f0ec', '#222327'],
    chrome: ['#f3f2ef', '#121315'],
    line: ['#dddbd5', '#2a2b30'],
    bar: ['#e2e0da', '#2a2b2f'],
    ink: ['#171719', '#f1f1ee'],
    'ink-2': ['#696762', '#8d8e93'],
    ok: ['#15803d', '#22c55e'],
    warn: ['#a16207', '#eab308'],
    bad: ['#d6264a', '#f04461'],
    info: ['#0369a1', '#38bdf8'],
    teal: ['#0f766e', '#14b8a6'],
    pink: ['#be185d', '#ec4899'],
  },
  classic: {
    bg: ['#f6f7f9', '#0e1117'],
    surface: ['#ffffff', '#141922'],
    'surface-2': ['#f2f4f7', '#1a202b'],
    chrome: ['#ffffff', '#141922'],
    line: ['#e1e5ec', '#283040'],
    bar: ['#e4e8ee', '#283041'],
    ink: ['#141922', '#d9dee8'],
    'ink-2': ['#5f6b7f', '#8e97a9'],
    ok: ['#15803d', '#22c55e'],
    warn: ['#b45309', '#f59e0b'],
    bad: ['#dc2626', '#ef4444'],
    info: ['#0369a1', '#38bdf8'],
    teal: ['#0f766e', '#14b8a6'],
    pink: ['#be185d', '#ec4899'],
  },
};

/** Read-only chips turn slate under a green accent (so there's only one green). */
export const GREEN_ACCENT_TEAL: Pair = ['#5b6678', '#94a3b8'];

/** Rows of the Theme studio table: token → what it's used for. */
export const STUDIO_TOKENS: ReadonlyArray<readonly [cssVar: string, usedFor: string]> = [
  ['--orq-bg', 'App background'],
  ['--orq-surface', 'Card'],
  ['--orq-surface-2', 'Raised / input'],
  ['--orq-line', 'Border'],
  ['--orq-ink', 'Text'],
  ['--orq-ink-2', 'Muted text'],
  ['--orq-accent', 'Accent (buttons, active)'],
  ['--orq-c1', 'Chart accent'],
  ['--orq-done', 'Done (neutral)'],
  ['--orq-ok', 'OK'],
  ['--orq-warn', 'Waiting'],
  ['--orq-bad', 'Failed / Stop all'],
  ['--orq-info', 'Running'],
];
