import type { Task, TaskStatus } from '@orqivo/shared';
import { cn, StatusChip } from '@orqivo/ui';
import { useEffect, useState } from 'react';
import { STATUS_VIEW } from './task-logic';

export function TaskStatusChip({ status, className }: { status: TaskStatus; className?: string }) {
  const v = STATUS_VIEW[status];
  return <StatusChip status={v.chip} label={v.label} className={className} />;
}

const RING: Record<TaskStatus, { color: string; fill: number }> = {
  queued: { color: 'var(--color-ink-2)', fill: 0 },
  running: { color: 'var(--color-info)', fill: 0.5 },
  needs_approval: { color: 'var(--color-warn)', fill: 0.75 },
  needs_input: { color: 'var(--color-warn)', fill: 0.75 },
  completed: { color: 'var(--color-ok)', fill: 1 },
  failed: { color: 'var(--color-bad)', fill: 1 },
  cancelled: { color: 'var(--color-ink-2)', fill: 1 },
};

/** Linear-style status ring: empty = queued, half = running, full = finished. */
export function StatusRing({
  status,
  decorative,
  className,
}: {
  status: TaskStatus;
  /** Hide from assistive tech when the text next to it already says the status. */
  decorative?: boolean;
  className?: string;
}) {
  const { color, fill } = RING[status];
  const r = 5;
  const c = 2 * Math.PI * r;
  return (
    <svg
      viewBox="0 0 14 14"
      className={cn('size-3.5 flex-none', className)}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : STATUS_VIEW[status].label}
      aria-hidden={decorative || undefined}
      data-status={status}
    >
      <circle cx="7" cy="7" r={r + 1} fill="none" stroke={color} strokeWidth="1.5" />
      {fill > 0 && fill < 1 ? (
        <circle
          cx="7"
          cy="7"
          r={r / 2}
          fill="none"
          stroke={color}
          strokeWidth={r}
          strokeDasharray={`${(c / 2) * fill} ${c}`}
          transform="rotate(-90 7 7)"
        />
      ) : null}
      {fill === 1 ? <circle cx="7" cy="7" r={r - 1} fill={color} /> : null}
    </svg>
  );
}

const PRIORITY_LABEL = { 1: 'Low', 2: 'Medium', 3: 'High' } as const;

/** Three signal bars; filled up to the task's priority. */
export function PriorityBars({ priority }: { priority: Task['priority'] }) {
  const p = Math.min(3, Math.max(1, priority)) as 1 | 2 | 3;
  return (
    <span
      role="img"
      aria-label={`Priority: ${PRIORITY_LABEL[p]}`}
      className="inline-flex h-3 flex-none items-end gap-[2px]"
    >
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn('w-[3px] rounded-[1px]', i <= p ? 'bg-ink-2' : 'bg-line')}
          style={{ height: `${4 + i * 2.5}px` }}
        />
      ))}
    </span>
  );
}

/** Current time that re-renders every `ms` (relative times, durations). */
export function useNow(ms = 15_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
