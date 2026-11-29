import { Tabs as TabsPrimitive, ToggleGroup } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../cn';

/* ---------- Tabs: underline tabs (Radix: arrow keys move, Home/End jump) ---------- */

export const Tabs = TabsPrimitive.Root;
export const TabsContent = TabsPrimitive.Content;

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn('flex min-w-0 items-center gap-1 border-b border-line', className)}
      {...props}
    />
  );
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        '-mb-px inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-2.5 py-2 text-[13px] text-ink-2 caps transition-colors hover:text-ink data-[state=active]:border-c1 data-[state=active]:font-semibold data-[state=active]:text-ink [&_svg]:size-4',
        'in-data-[case=upper]:text-[11.5px]',
        className,
      )}
      {...props}
    />
  );
}

/* ---------- ViewTabs: the boxed tab bar under a page header (views + right-side tools) ---------- */

export interface ViewTabsProps extends Omit<ComponentProps<typeof TabsPrimitive.Root>, 'children'> {
  views: ReadonlyArray<{ value: string; label: ReactNode; icon?: ReactNode }>;
  /** Right side: filters, view options. */
  tools?: ReactNode;
  'aria-label': string;
  /** The views' panels: one `<TabsContent value=…>` per view (each tab controls its panel). */
  children: ReactNode;
}

export function ViewTabs({
  views,
  tools,
  className,
  'aria-label': ariaLabel,
  children,
  ...props
}: ViewTabsProps) {
  return (
    <TabsPrimitive.Root {...props}>
      <div
        className={cn(
          'flex h-11 min-w-0 items-center gap-1 rounded-card border border-line bg-surface pl-2 pr-1.5 sheen',
          className,
        )}
      >
        <TabsPrimitive.List
          aria-label={ariaLabel}
          className="flex h-full min-w-0 items-stretch gap-0.5"
        >
          {views.map((v) => (
            <TabsPrimitive.Trigger
              key={v.value}
              value={v.value}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap px-2.5 text-[13px] text-ink-2 caps hover:text-ink data-[state=active]:font-semibold data-[state=active]:text-ink data-[state=active]:shadow-[inset_0_-2px_0_var(--orq-c1)] in-data-[case=upper]:text-[11.5px] [&_svg]:size-4"
            >
              {v.icon}
              {v.label}
            </TabsPrimitive.Trigger>
          ))}
        </TabsPrimitive.List>
        <span className="flex-1" />
        {tools}
      </div>
      {children}
    </TabsPrimitive.Root>
  );
}

/* ---------- Segmented / PillTabs: one choice from a few (Today · Week · Month) ---------- */

export interface SegmentedProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: ReadonlyArray<{ value: T; label: ReactNode }>;
  'aria-label': string;
  size?: 'sm' | 'md';
  className?: string;
}

export function Segmented<T extends string>({
  value,
  onValueChange,
  options,
  size = 'md',
  className,
  'aria-label': ariaLabel,
}: SegmentedProps<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      // Radix sends '' when the active item is clicked again; keep one option always selected.
      onValueChange={(v) => {
        if (v) onValueChange(v as T);
      }}
      aria-label={ariaLabel}
      className={cn(
        // w-fit: hug the options even inside a stretching flex column
        'inline-flex w-fit flex-none overflow-hidden rounded-ctl border border-line bg-surface',
        className,
      )}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          className={cn(
            'cursor-pointer whitespace-nowrap border-r border-line text-ink-2 last:border-r-0 hover:text-ink data-[state=on]:bg-accent/20 data-[state=on]:font-semibold data-[state=on]:text-ink',
            size === 'sm' ? 'h-6 px-2.5 text-[11.5px]' : 'h-8 px-3 text-xs',
          )}
        >
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
