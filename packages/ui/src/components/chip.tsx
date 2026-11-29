import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../cn';

/* One color per meaning, everywhere (tables, cards, workflow nodes). Text uses the *-ink tokens
   so it stays readable (WCAG AA) on the tinted background, in both modes. */
export const chipVariants = cva(
  'inline-flex h-[22px] flex-none items-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-[11px] font-semibold leading-none [&_svg]:size-3',
  {
    variants: {
      tone: {
        neutral: 'border-line bg-surface-2 text-ink-2',
        accent: 'border-transparent bg-accent/15 text-accent-ink',
        ok: 'border-transparent bg-ok/12 text-ok-ink',
        warn: 'border-transparent bg-warn/13 text-warn-ink',
        bad: 'border-transparent bg-bad/12 text-bad-ink',
        info: 'border-transparent bg-info/12 text-info-ink',
        teal: 'border-transparent bg-teal/12 text-teal-ink',
        pink: 'border-transparent bg-pink/12 text-pink-ink',
        pro: 'border-dashed border-warn/60 bg-transparent text-warn-ink',
      },
      /** A leading dot in the chip's color (status chips). */
      dot: {
        true: "before:size-[5px] before:flex-none before:rounded-full before:bg-current before:content-['']",
        false: '',
      },
    },
    defaultVariants: { tone: 'neutral', dot: false },
  },
);

export type ChipTone = NonNullable<VariantProps<typeof chipVariants>['tone']>;

export type ChipProps = ComponentProps<'span'> & VariantProps<typeof chipVariants>;

export function Chip({ className, tone, dot, ...props }: ChipProps) {
  return (
    <span data-slot="chip" className={cn(chipVariants({ tone, dot }), className)} {...props} />
  );
}

/* ---------- StatusChip ---------- */

export type TaskStatus =
  'running' | 'completed' | 'needs_approval' | 'failed' | 'idle' | 'queued' | 'paused';

export const STATUS_META: Record<TaskStatus, { label: string; tone: ChipTone }> = {
  running: { label: 'Running', tone: 'info' },
  completed: { label: 'Completed', tone: 'ok' },
  needs_approval: { label: 'Needs approval', tone: 'warn' },
  failed: { label: 'Failed', tone: 'bad' },
  idle: { label: 'Idle', tone: 'neutral' },
  queued: { label: 'Queued', tone: 'neutral' },
  paused: { label: 'Paused', tone: 'neutral' },
};

export function StatusChip({
  status,
  label,
  className,
}: {
  status: TaskStatus;
  /** Override the default label (e.g. “Waiting for you”). */
  label?: string;
  className?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <Chip
      tone={meta.tone}
      dot
      data-status={status}
      className={cn(status === 'running' && 'orq-chip-run', className)}
    >
      {label ?? meta.label}
    </Chip>
  );
}

/* ---------- PermissionChip: how much an agent may do on its own ---------- */

export type PermissionLevel = 'read_only' | 'assisted' | 'autonomous';

export const PERMISSION_META: Record<
  PermissionLevel,
  { label: string; tone: ChipTone; hint: string }
> = {
  read_only: { label: 'Read-only', tone: 'teal', hint: 'Can read, never changes anything' },
  assisted: { label: 'Assisted', tone: 'info', hint: 'Asks before risky actions' },
  autonomous: { label: 'Autonomous', tone: 'pink', hint: 'Acts on its own inside its rules' },
};

export function PermissionChip({
  level,
  className,
}: {
  level: PermissionLevel;
  className?: string;
}) {
  const meta = PERMISSION_META[level];
  return (
    <Chip tone={meta.tone} title={meta.hint} data-permission={level} className={className}>
      {meta.label}
    </Chip>
  );
}

/* ---------- FilterChip: toggleable filter, optionally removable ---------- */

export interface FilterChipProps extends Omit<ComponentProps<'button'>, 'onClick'> {
  selected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  /** Shows an × button that calls this. */
  onRemove?: () => void;
  icon?: ReactNode;
}

export function FilterChip({
  selected = false,
  onSelectedChange,
  onRemove,
  icon,
  children,
  className,
  ...props
}: FilterChipProps) {
  return (
    <span
      className={cn(
        'inline-flex h-7 flex-none items-center rounded-ctl border text-xs font-semibold transition-colors',
        selected
          ? 'border-transparent bg-accent/15 text-accent-ink'
          : 'border-line bg-surface text-ink-2 hover:text-ink',
        className,
      )}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onSelectedChange?.(!selected)}
        className={cn(
          'inline-flex h-full cursor-pointer items-center gap-1.5 pl-2.5 [&_svg]:size-3.5',
          onRemove ? 'pr-1' : 'pr-2.5',
        )}
        {...props}
      >
        {icon}
        {children}
      </button>
      {onRemove ? (
        <button
          type="button"
          aria-label={`Remove filter ${typeof children === 'string' ? children : ''}`.trim()}
          onClick={onRemove}
          className="mr-1 grid size-5 cursor-pointer place-items-center rounded-full hover:bg-ink-2/15"
        >
          <X className="size-3" aria-hidden />
        </button>
      ) : null}
    </span>
  );
}
