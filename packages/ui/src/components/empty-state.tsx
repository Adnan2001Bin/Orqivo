import type { ReactNode } from 'react';
import { cn } from '../cn';

export interface EmptyStateProps {
  icon: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Primary + secondary actions. */
  actions?: ReactNode;
  className?: string;
}

/** What a page shows before there's data: what this is, why it's empty, what to do next. */
export function EmptyState({ icon, title, description, actions, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-card border border-dashed border-line px-6 py-10 text-center',
        className,
      )}
    >
      <div className="grid size-12 place-items-center rounded-in border border-line bg-surface-2 text-c1 glow-accent [&_svg]:size-6">
        {icon}
      </div>
      <div className="flex max-w-sm flex-col gap-1">
        <h3 className="font-display text-sm caps">{title}</h3>
        {description ? <p className="text-[13px] text-ink-2">{description}</p> : null}
      </div>
      {actions ? <div className="mt-1 flex flex-wrap justify-center gap-2">{actions}</div> : null}
    </div>
  );
}
