import { CircleCheck, CircleX, Clock, Loader } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../cn';
import { showLegend, TONE_COLOR, type ChartTone } from './rules';

export const TONE_ICON: Record<Exclude<ChartTone, 'accent'>, ReactNode> = {
  done: <CircleCheck aria-hidden />,
  failed: <CircleX aria-hidden />,
  waiting: <Clock aria-hidden />,
  running: <Loader aria-hidden />,
};

/** Legend: rendered only for 2+ series. */
export function ChartLegend({
  items,
  className,
}: {
  items: ReadonlyArray<{ label: string; tone: ChartTone }>;
  className?: string;
}) {
  if (!showLegend(items.length)) return null;
  return (
    <ul
      aria-label="Legend"
      className={cn(
        'flex flex-none flex-wrap items-center gap-3 text-[11.5px] text-ink-2',
        className,
      )}
    >
      {items.map((i) => (
        <li key={i.label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <i
            className="block h-[3px] w-3 rounded-full"
            style={{ backgroundColor: TONE_COLOR[i.tone] }}
            aria-hidden
          />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

/** Tooltip body shared by the Recharts charts. */
export function TooltipCard({
  title,
  rows,
}: {
  title: ReactNode;
  rows: ReadonlyArray<{ label: string; value: ReactNode; tone: ChartTone }>;
}) {
  return (
    <div className="rounded-[6px] bg-ink px-2.5 py-1.5 text-[11.5px] text-bg shadow-pop">
      <div className="font-semibold">{title}</div>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-1.5">
          {rows.length > 1 ? (
            <i
              className="block size-2 rounded-[2px]"
              style={{ backgroundColor: TONE_COLOR[r.tone] }}
              aria-hidden
            />
          ) : null}
          <span className="opacity-80">{r.label}</span>
          <span className="ml-auto pl-3 font-semibold">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

/** Ticks 0…max in `count` even steps, with a “nice” max (1, 2, 2.5, 5 × 10ⁿ). */
export function niceTicks(maxValue: number, count = 3): number[] {
  if (maxValue <= 0) return [0, 1];
  const raw = maxValue / (count - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag;
  return Array.from({ length: count }, (_, i) => +(i * step).toFixed(6));
}
