import type { ReactNode } from 'react';
import { cn } from '../cn';
import { niceTicks, TONE_ICON } from './parts';
import { assertChartTones, TONE_COLOR, type ChartTone } from './rules';

/* ---------- Sparkline: tiny trend in a KPI card ---------- */

export function Sparkline({
  points,
  tone = 'accent',
  label,
  width = 72,
  height = 22,
}: {
  points: readonly number[];
  /** accent = normal trend, failed = a metric where up is bad. */
  tone?: 'accent' | 'failed';
  label: string;
  width?: number;
  height?: number;
}) {
  const mx = Math.max(...points);
  const mn = Math.min(...points);
  const d = points
    .map((v, i) => {
      const x = points.length > 1 ? (i / (points.length - 1)) * width : width / 2;
      const y = height - 2 - ((v - mn) / (mx - mn || 1)) * (height - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className="flex-none overflow-visible"
    >
      <polyline
        points={d}
        fill="none"
        stroke={TONE_COLOR[tone]}
        strokeWidth={1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ---------- Donut + callouts: status share (done grey, failed red, waiting yellow) ---------- */

export type StatusTone = Exclude<ChartTone, 'accent'>;

export interface DonutSegment {
  label: string;
  value: number;
  tone: StatusTone;
}

export interface DonutProps {
  segments: ReadonlyArray<DonutSegment>;
  /** Big number in the middle (defaults to the total). */
  center?: ReactNode;
  /** Small text under it (“tasks”). */
  sub?: string;
  size?: number;
  title: string;
  /** Show callout cards (value + icon + label) next to the ring. */
  callouts?: boolean;
  className?: string;
}

export function Donut({
  segments,
  center,
  sub,
  size = 140,
  title,
  callouts = true,
  className,
}: DonutProps) {
  assertChartTones(segments.map((s) => s.tone));
  const total = segments.reduce((a, s) => a + s.value, 0);
  const pct = (v: number) => (total ? (v / total) * 100 : 0);
  // where each segment starts on the ring (cumulative share of the ones before it)
  const starts = segments.map((_, i) => segments.slice(0, i).reduce((a, s) => a + pct(s.value), 0));
  const summary = segments
    .map((s) => `${s.label} ${s.value} (${pct(s.value).toFixed(1)}%)`)
    .join(', ');
  return (
    <div className={cn('flex min-w-0 flex-wrap items-center gap-5', className)}>
      <div className="relative flex-none" style={{ width: size, height: size }}>
        <svg
          role="img"
          aria-label={`${title}: ${summary}`}
          viewBox="0 0 100 100"
          className="block size-full -rotate-90"
        >
          <circle cx="50" cy="50" r="40" fill="none" stroke="var(--orq-bar)" strokeWidth="12" />
          {segments.map((s, i) => {
            const p = pct(s.value);
            // a small gap between segments; tiny shares still show a sliver
            const len = p > 0 ? Math.max(p - 0.6, 0.5) : 0;
            return (
              <circle
                key={s.label}
                cx="50"
                cy="50"
                r="40"
                pathLength={100}
                fill="none"
                stroke={TONE_COLOR[s.tone]}
                strokeWidth="12"
                strokeDasharray={`${len} ${100 - len}`}
                strokeDashoffset={-(starts[i] ?? 0)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center" aria-hidden>
          <b className="font-display leading-none" style={{ fontSize: Math.round(size / 5.6) }}>
            {center ?? total}
          </b>
          {sub ? <span className="mt-0.5 text-[11px] text-ink-2">{sub}</span> : null}
        </div>
      </div>
      {callouts ? (
        <ul className="flex min-w-0 flex-col gap-2">
          {segments.map((s) => (
            <li
              key={s.label}
              className="min-w-36 rounded-in border border-line bg-surface-2 px-3 py-1.5"
            >
              <b className="block font-display text-base leading-tight">
                {pct(s.value).toFixed(1)}%
              </b>
              <span className="flex items-center gap-1.5 text-[11.5px] text-ink-2">
                <em
                  className="inline-flex not-italic [&_svg]:size-3.5"
                  style={{ color: TONE_COLOR[s.tone] }}
                >
                  {TONE_ICON[s.tone]}
                </em>
                {s.label} · {s.value}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/* ---------- HBarChart: ranked amounts with rich labels (avatar + name), accent ---------- */

export interface HBarChartProps {
  rows: ReadonlyArray<{
    key: string;
    label: ReactNode;
    value: number;
    /** plain text for screen readers */ name: string;
  }>;
  title: string;
  /** Axis max; defaults to a nice number above the largest value. */
  max?: number;
  className?: string;
}

export function HBarChart({ rows, title, max, className }: HBarChartProps) {
  const ticks = niceTicks(max ?? Math.max(0, ...rows.map((r) => r.value)), 4);
  const mx = max ?? ticks[ticks.length - 1] ?? 1;
  const grid = ticks.map((t) => (
    <i
      key={t}
      className="absolute inset-y-0 w-0 border-l border-grid"
      style={{ left: `${(t / mx) * 100}%` }}
    />
  ));
  return (
    <figure className={cn('m-0 flex min-w-0 flex-col', className)}>
      <figcaption className="sr-only">{title}</figcaption>
      <ul className="flex flex-col">
        {rows.map((r) => (
          <li
            key={r.key}
            aria-label={`${r.name}: ${r.value}`}
            className="grid h-9 grid-cols-[minmax(0,140px)_minmax(0,1fr)_32px] items-center gap-2.5"
          >
            <span className="flex min-w-0 items-center gap-2 truncate text-xs" aria-hidden>
              {r.label}
            </span>
            <div className="relative h-full" aria-hidden>
              {grid}
              <div
                className="absolute top-1/2 left-0 h-2 -translate-y-1/2 rounded-r-[4px] bg-c1 orq-bar-glow"
                style={{ width: `${Math.min(100, (r.value / mx) * 100)}%` }}
              />
            </div>
            <span className="text-right font-mono text-xs text-ink-2" aria-hidden>
              {r.value}
            </span>
          </li>
        ))}
      </ul>
      <div className="grid h-4 grid-cols-[minmax(0,140px)_minmax(0,1fr)_32px] gap-2.5" aria-hidden>
        <span />
        <div className="relative">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute top-0.5 -translate-x-1/2 text-[10.5px] text-ink-2"
              style={{ left: `${(t / mx) * 100}%` }}
            >
              {t}
            </span>
          ))}
        </div>
        <span />
      </div>
    </figure>
  );
}

/* ---------- Heatmap: activity by day × hour, one accent scale ---------- */

export interface HeatmapProps {
  /** values[row][col] */
  values: ReadonlyArray<ReadonlyArray<number>>;
  rowLabels: readonly string[];
  colLabels?: readonly string[];
  title: string;
  unit: string;
  className?: string;
}

export function Heatmap({ values, rowLabels, colLabels, title, unit, className }: HeatmapProps) {
  const mx = Math.max(1, ...values.flat());
  const cols = values[0]?.length ?? 0;
  return (
    <figure className={cn('m-0 min-w-0', className)}>
      <figcaption className="sr-only">{title}</figcaption>
      <div
        className="grid items-center gap-[3px]"
        style={{ gridTemplateColumns: `36px repeat(${cols}, minmax(0, 1fr))` }}
      >
        {values.map((row, r) => (
          <div key={rowLabels[r] ?? r} className="contents">
            <span className="text-[10.5px] text-ink-2">{rowLabels[r]}</span>
            {row.map((v, c) => (
              <span
                key={c}
                title={`${rowLabels[r] ?? ''} ${colLabels?.[c] ?? c}: ${v} ${unit}`}
                className="aspect-square rounded-[3px]"
                style={{
                  backgroundColor:
                    v === 0
                      ? 'var(--orq-bar)'
                      : `color-mix(in oklab, var(--orq-c1) ${Math.round(18 + (v / mx) * 82)}%, transparent)`,
                }}
              />
            ))}
          </div>
        ))}
        {colLabels ? (
          <>
            <span />
            {colLabels.map((l, i) => (
              <span key={i} className="text-center text-[10px] text-ink-2">
                {l}
              </span>
            ))}
          </>
        ) : null}
      </div>
    </figure>
  );
}

/* ---------- Gauge: one value against a limit (usage, success rate) ---------- */

export interface GaugeProps {
  /** 0–100 */
  value: number;
  label: string;
  /** Text in the middle (defaults to “value%”). */
  display?: ReactNode;
  /** accent = amount; failed/waiting when it's a warning (e.g. near a limit). */
  tone?: 'accent' | 'waiting' | 'failed';
  size?: number;
  className?: string;
}

export function Gauge({
  value,
  label,
  display,
  tone = 'accent',
  size = 140,
  className,
}: GaugeProps) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn('relative flex-none', className)}
      style={{ width: size, height: size * 0.62 }}
    >
      <svg
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(v)}
        viewBox="0 0 100 60"
        className="block size-full"
      >
        <path
          d="M10 55 A40 40 0 0 1 90 55"
          fill="none"
          stroke="var(--orq-bar)"
          strokeWidth="9"
          strokeLinecap="round"
          pathLength={100}
        />
        <path
          d="M10 55 A40 40 0 0 1 90 55"
          fill="none"
          stroke={TONE_COLOR[tone]}
          strokeWidth="9"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${v} 100`}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center" aria-hidden>
        <b className="font-display text-xl leading-none">{display ?? `${Math.round(v)}%`}</b>
        <span className="block text-[11px] text-ink-2">{label}</span>
      </div>
    </div>
  );
}
