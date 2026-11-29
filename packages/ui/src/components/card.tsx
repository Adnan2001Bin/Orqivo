import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../cn';

/** Surface for grouped content. Gets a faint sheen when Effects = Glow. */
export function Card({
  className,
  dashed,
  ...props
}: ComponentProps<'div'> & { dashed?: boolean }) {
  return (
    <div
      data-slot="card"
      className={cn(
        'min-w-0 rounded-card border border-line p-4 text-ink',
        dashed ? 'border-dashed bg-transparent' : 'bg-surface shadow-card sheen',
        className,
      )}
      {...props}
    />
  );
}

export interface CardHeaderProps extends Omit<ComponentProps<'div'>, 'title'> {
  title: ReactNode;
  /** Right side: filter chip, legend, actions. */
  actions?: ReactNode;
  /** Heading level for the title (default h3). */
  as?: 'h2' | 'h3' | 'h4';
}

export function CardHeader({ title, actions, as: H = 'h3', className, ...props }: CardHeaderProps) {
  return (
    <div className={cn('mb-3 flex min-w-0 items-center gap-2', className)} {...props}>
      <H className="min-w-0 flex-1 truncate font-display text-xs caps">{title}</H>
      {actions}
    </div>
  );
}
