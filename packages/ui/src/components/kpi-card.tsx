import type { ReactNode } from 'react';
import { cn } from '../cn';
import { Card } from './card';

export interface KpiCardProps {
  title: ReactNode;
  value: ReactNode;
  /** Caption under the number, e.g. “+12% vs last week”. */
  caption?: ReactNode;
  /** good = OK color, bad = red, muted = grey (default). */
  trend?: 'good' | 'bad' | 'muted';
  /** Bottom-right: a Sparkline or a filter chip. */
  aside?: ReactNode;
  className?: string;
}

/** KPI card (turbo style): title · big number · caption · chip or sparkline. */
export function KpiCard({
  title,
  value,
  caption,
  trend = 'muted',
  aside,
  className,
}: KpiCardProps) {
  return (
    <Card className={cn('flex flex-col gap-2.5 px-4 py-3.5', className)}>
      <h3 className="truncate text-[13px] font-semibold text-ink caps in-data-[case=upper]:text-[11.5px]">
        {title}
      </h3>
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-display text-[26px] leading-[1.1] in-data-[font=wide]:text-[22px]">
            {value}
          </span>
          {caption ? (
            <span
              className={cn(
                'truncate text-xs',
                trend === 'good' && 'text-ok-ink',
                trend === 'bad' && 'text-bad-ink',
                trend === 'muted' && 'text-ink-2',
              )}
            >
              {caption}
            </span>
          ) : null}
        </div>
        {aside}
      </div>
    </Card>
  );
}
