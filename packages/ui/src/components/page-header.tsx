import type { ReactNode } from 'react';
import { cn } from '../cn';
import { LiveDot } from './live-dot';

export interface PageHeaderProps {
  /** Icon in the tile on the left (a lucide icon element). */
  icon: ReactNode;
  title: ReactNode;
  /** Status line under the title, e.g. “2 agents running · 3 need you”. */
  status?: ReactNode;
  /** Show the green live dot before the status line. */
  live?: boolean;
  /** Right side: primary actions, pill tabs. */
  actions?: ReactNode;
  className?: string;
}

/** The same header on every page: icon tile · title · status line · actions. */
export function PageHeader({ icon, title, status, live, actions, className }: PageHeaderProps) {
  return (
    <header className={cn('flex min-w-0 items-center gap-3', className)}>
      <div className="grid size-10 flex-none place-items-center rounded-in border border-line bg-surface-2 text-c1 [&_svg]:size-5 in-data-[skin=classic]:border-transparent in-data-[skin=classic]:bg-accent/15">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-lg leading-tight caps">{title}</h1>
        {status ? (
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-xs text-ink-2">
            {live ? <LiveDot /> : null}
            <span className="truncate">{status}</span>
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-none items-center gap-2">{actions}</div> : null}
    </header>
  );
}
