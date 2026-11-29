// Chart rules (Monitoring decision + Component library “Chart kit”):
//  - single-series amounts use the accent (c1, darkened in light mode)
//  - status charts: done = neutral grey, failed = red, waiting = yellow, running = blue, each with an icon + label
//  - the accent never shares a chart with status colors
//  - legend only for 2+ series
//  - quiet gridlines, 4px rounded data ends, hover = tooltip

export type ChartTone = 'accent' | 'done' | 'failed' | 'waiting' | 'running';

export const TONE_COLOR: Record<ChartTone, string> = {
  accent: 'var(--orq-c1)',
  done: 'var(--orq-done)',
  failed: 'var(--orq-bad)',
  waiting: 'var(--orq-warn)',
  running: 'var(--orq-info)',
};

export const TONE_SOFT: Record<ChartTone, string> = {
  accent: 'var(--orq-c1-soft)',
  done: 'var(--orq-done-soft)',
  failed: 'color-mix(in oklab, var(--orq-bad) 18%, transparent)',
  waiting: 'color-mix(in oklab, var(--orq-warn) 18%, transparent)',
  running: 'color-mix(in oklab, var(--orq-info) 18%, transparent)',
};

/** Null when the tones follow the rules, otherwise what's wrong. */
export function chartToneError(tones: readonly ChartTone[]): string | null {
  if (tones.includes('accent') && tones.some((t) => t !== 'accent')) {
    return 'The accent is for single-series amounts; it never shares a chart with status colors.';
  }
  if (tones.filter((t) => t === 'accent').length > 1) {
    return 'Only one series may use the accent.';
  }
  return null;
}

/** Throws in development and tests so a rule break is caught early; silent in production. */
export function assertChartTones(tones: readonly ChartTone[]): void {
  const err = chartToneError(tones);
  if (err && import.meta.env?.MODE !== 'production') throw new Error(err);
}

/** Legend is shown only when there are 2+ series. */
export function showLegend(seriesCount: number): boolean {
  return seriesCount >= 2;
}
