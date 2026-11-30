import { Check } from 'lucide-react';
import { Progress as ProgressPrimitive } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { Toaster as Sonner, toast } from 'sonner';
import { cn } from '../cn';

/* ---------- Toast (sonner), styled with the tokens ---------- */

export { toast };

/** Mount once near the root. Theme follows the resolved mode on <html>. */
export function Toaster({
  mode,
  ...props
}: ComponentProps<typeof Sonner> & { mode?: 'dark' | 'light' }) {
  return (
    <Sonner
      theme={mode}
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast:
            '!rounded-in !border !border-line !bg-surface !text-ink !shadow-pop !font-sans !text-[13px]',
          description: '!text-ink-2',
          actionButton: '!bg-accent !text-accent-fg !rounded-ctl',
          cancelButton: '!bg-surface-2 !text-ink !rounded-ctl',
          success: '[&_[data-icon]]:!text-ok',
          error: '[&_[data-icon]]:!text-bad',
          warning: '[&_[data-icon]]:!text-warn',
          info: '[&_[data-icon]]:!text-info',
        },
      }}
      {...props}
    />
  );
}

/* ---------- Kbd ---------- */

export function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-b-2 border-line bg-surface-2 px-1 font-mono text-[10.5px] font-medium text-ink-2',
        className,
      )}
      {...props}
    />
  );
}

/* ---------- Progress ---------- */

export interface ProgressProps {
  /** 0–100. Omit for an indeterminate bar. */
  value?: number;
  label: string;
  /** Show “42%” to the right. */
  showValue?: boolean;
  tone?: 'accent' | 'ok' | 'warn' | 'bad';
  className?: string;
}

const fills = { accent: 'bg-c1', ok: 'bg-ok', warn: 'bg-warn', bad: 'bg-bad' } as const;

export function Progress({ value, label, showValue, tone = 'accent', className }: ProgressProps) {
  const v = value === undefined ? undefined : Math.max(0, Math.min(100, value));
  return (
    <div className={cn('flex min-w-0 items-center gap-2', className)}>
      <ProgressPrimitive.Root
        aria-label={label}
        value={v ?? null}
        className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-bar"
      >
        <ProgressPrimitive.Indicator
          className={cn(
            'h-full rounded-full transition-[width] duration-300',
            fills[tone],
            v === undefined && 'w-1/3 animate-pulse',
          )}
          style={v === undefined ? undefined : { width: `${v}%` }}
        />
      </ProgressPrimitive.Root>
      {showValue && v !== undefined ? (
        <span className="w-9 flex-none text-right font-mono text-[11px] text-ink-2">
          {Math.round(v)}%
        </span>
      ) : null}
    </div>
  );
}

/* ---------- Stepper (onboarding, builders) ---------- */

export interface StepperProps {
  steps: ReadonlyArray<{ label: ReactNode; description?: ReactNode }>;
  /** Index of the current step; earlier steps are done. */
  current: number;
  orientation?: 'vertical' | 'horizontal';
  className?: string;
}

export function Stepper({ steps, current, orientation = 'vertical', className }: StepperProps) {
  return (
    <ol
      className={cn(
        'flex min-w-0 gap-1',
        orientation === 'vertical' ? 'flex-col' : 'flex-row flex-wrap',
        className,
      )}
    >
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        return (
          <li
            key={i}
            aria-current={state === 'current' ? 'step' : undefined}
            data-state={state}
            className={cn(
              'flex min-w-0 items-center gap-2.5 rounded-in px-2.5 py-2 text-[13px]',
              state === 'current' ? 'bg-accent/14 font-semibold text-ink' : 'text-ink-2',
            )}
          >
            <span
              className={cn(
                'grid size-6 flex-none place-items-center rounded-full border-[1.5px] text-[11px] font-bold',
                state === 'done' && 'border-ok-solid bg-ok-solid text-ok-solid-fg',
                state === 'current' && 'border-accent text-accent-ink',
                state === 'todo' && 'border-line',
              )}
            >
              {state === 'done' ? <Check className="size-3.5" aria-label="Done" /> : i + 1}
            </span>
            <span className="min-w-0">
              <span className="block truncate">{s.label}</span>
              {s.description ? (
                <span className="block truncate text-xs font-normal text-ink-2">
                  {s.description}
                </span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Skeleton (loading placeholder) ---------- */

/** Grey block that stands in for content while it loads. Size it with classes (h-4 w-32…). */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn('animate-pulse rounded-in bg-bar motion-reduce:animate-none', className)}
      {...props}
    />
  );
}
