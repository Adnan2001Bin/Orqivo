import { Command as Cmdk } from 'cmdk';
import { Check, ChevronDown } from 'lucide-react';
import { Popover, Select as SelectPrimitive } from 'radix-ui';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { cn } from '../cn';

const field =
  'w-full min-w-0 rounded-ctl border border-line bg-bg text-[13px] text-ink placeholder:text-ink-2 transition-[border-color,box-shadow] outline-none focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent/25 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-bad';

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return (
    <input type={type} data-slot="input" className={cn(field, 'h-8 px-3', className)} {...props} />
  );
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        field,
        // multi-line fields never take pill corners: the inner radius (11px Phoenix · 8px soft · 3px sharp)
        'min-h-20 resize-y rounded-in px-3 py-2',
        className,
      )}
      {...props}
    />
  );
}

/** Label + control + hint/error, wired with ids for screen readers. */
export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  children: (ids: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode;
  className?: string;
}) {
  const id = useId();
  const descId = hint || error ? `${id}-desc` : undefined;
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-xs font-semibold text-ink">
        {label}
      </label>
      {children({ id, 'aria-describedby': descId, 'aria-invalid': error ? true : undefined })}
      {error ? (
        <p id={descId} className="text-xs text-bad-ink">
          {error}
        </p>
      ) : hint ? (
        <p id={descId} className="text-xs text-ink-2">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/* ---------- Select (Radix: full keyboard support, typeahead) ---------- */

export interface SelectOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface SelectProps extends Omit<ComponentProps<typeof SelectPrimitive.Root>, 'children'> {
  options: ReadonlyArray<SelectOption>;
  placeholder?: string;
  id?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  className?: string;
  size?: 'sm' | 'md';
}

const popover = 'z-50 overflow-hidden rounded-in border border-line bg-surface text-ink shadow-pop';

export function Select({
  options,
  placeholder = 'Select…',
  id,
  className,
  size = 'md',
  'aria-label': ariaLabel,
  'aria-describedby': describedBy,
  ...props
}: SelectProps) {
  return (
    <SelectPrimitive.Root {...props}>
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        className={cn(
          'inline-flex min-w-0 cursor-pointer items-center justify-between gap-2 rounded-ctl border border-line bg-surface-2 text-ink outline-none focus-visible:border-accent data-[placeholder]:text-ink-2',
          size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-[13px]',
          className,
        )}
      >
        <span className="truncate">
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon>
          <ChevronDown className="size-3.5 text-ink-2" aria-hidden />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className={cn(popover, 'min-w-(--radix-select-trigger-width)')}
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((o) => (
              <SelectPrimitive.Item
                key={o.value}
                value={o.value}
                disabled={o.disabled}
                className="relative flex cursor-pointer select-none items-center gap-2 rounded-[calc(var(--orq-r-in)-4px)] py-1.5 pl-7 pr-3 text-[13px] outline-none data-[disabled]:opacity-50 data-[highlighted]:bg-surface-2"
              >
                <SelectPrimitive.ItemIndicator className="absolute left-2">
                  <Check className="size-3.5 text-accent-ink" aria-hidden />
                </SelectPrimitive.ItemIndicator>
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

/* ---------- Combobox: searchable select (Popover + cmdk) ---------- */

export interface ComboboxProps {
  options: ReadonlyArray<{ value: string; label: string }>;
  value: string | null;
  onValueChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  'aria-label': string;
  className?: string;
}

export function Combobox({
  options,
  value,
  onValueChange,
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  emptyText = 'No matches',
  className,
  'aria-label': ariaLabel,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        role="combobox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={cn(
          'inline-flex h-8 min-w-0 cursor-pointer items-center justify-between gap-2 rounded-ctl border border-line bg-surface-2 px-3 text-[13px] outline-none focus-visible:border-accent',
          current ? 'text-ink' : 'text-ink-2',
          className,
        )}
      >
        <span className="truncate">{current?.label ?? placeholder}</span>
        <ChevronDown className="size-3.5 text-ink-2" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={4}
          align="start"
          className={cn(popover, 'w-(--radix-popover-trigger-width) min-w-48')}
        >
          <Cmdk label={ariaLabel}>
            <Cmdk.Input
              placeholder={searchPlaceholder}
              className="h-9 w-full border-b border-line bg-transparent px-3 text-[13px] text-ink outline-none placeholder:text-ink-2"
            />
            <Cmdk.List className="max-h-60 overflow-y-auto p-1">
              <Cmdk.Empty className="px-3 py-2 text-xs text-ink-2">{emptyText}</Cmdk.Empty>
              {options.map((o) => (
                <Cmdk.Item
                  key={o.value}
                  value={o.label}
                  onSelect={() => {
                    onValueChange(o.value);
                    setOpen(false);
                  }}
                  className="relative flex cursor-pointer items-center gap-2 rounded-[calc(var(--orq-r-in)-4px)] py-1.5 pl-7 pr-3 text-[13px] data-[selected=true]:bg-surface-2"
                >
                  {o.value === value ? (
                    <Check className="absolute left-2 size-3.5 text-accent-ink" aria-hidden />
                  ) : null}
                  {o.label}
                </Cmdk.Item>
              ))}
            </Cmdk.List>
          </Cmdk>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
