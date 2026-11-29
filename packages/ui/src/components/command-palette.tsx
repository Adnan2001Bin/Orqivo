import { Command as Cmdk } from 'cmdk';
import { Search } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import type { ReactNode } from 'react';
import { cn } from '../cn';
import { Kbd } from './feedback';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  icon?: ReactNode;
  /** Shortcut hint, e.g. ['Ctrl', 'N']. */
  shortcut?: readonly string[];
  /** Extra words that should match the search. */
  keywords?: readonly string[];
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: ReadonlyArray<CommandItem>;
  placeholder?: string;
}

/** Ctrl+K palette shell. The app (C04) owns the shortcut and the items; this is the look + keyboard. */
export function CommandPalette({
  open,
  onOpenChange,
  items,
  placeholder = 'Search or run a command…',
}: CommandPaletteProps) {
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[14vh] z-50 w-[min(600px,calc(100vw-32px))] -translate-x-1/2 overflow-hidden rounded-card border border-line bg-surface text-ink shadow-pop outline-none"
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <Cmdk label="Command palette" loop>
            <div className="flex items-center gap-2 border-b border-line px-4">
              <Search className="size-4 flex-none text-ink-2" aria-hidden />
              <Cmdk.Input
                placeholder={placeholder}
                className="h-12 w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-2"
              />
              <Kbd>Esc</Kbd>
            </div>
            <Cmdk.List className="max-h-[min(60vh,420px)] overflow-y-auto p-2">
              <Cmdk.Empty className="px-3 py-6 text-center text-[13px] text-ink-2">
                Nothing found.
              </Cmdk.Empty>
              {groups.map((g) => (
                <Cmdk.Group
                  key={g}
                  heading={g}
                  className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.12em] [&_[cmdk-group-heading]]:text-ink-2"
                >
                  {items
                    .filter((i) => i.group === g)
                    .map((i) => (
                      <Cmdk.Item
                        key={i.id}
                        value={`${i.label} ${i.id}`}
                        keywords={i.keywords ? [...i.keywords] : undefined}
                        onSelect={() => {
                          onOpenChange(false);
                          i.onSelect();
                        }}
                        className={cn(
                          'flex cursor-pointer items-center gap-2.5 rounded-in px-2.5 py-2 text-[13px] text-ink-2 [&_svg]:size-4',
                          'data-[selected=true]:bg-accent/12 data-[selected=true]:text-ink',
                        )}
                      >
                        {i.icon}
                        <span className="min-w-0 flex-1 truncate">{i.label}</span>
                        {i.shortcut ? (
                          <span className="flex gap-1">
                            {i.shortcut.map((k) => (
                              <Kbd key={k}>{k}</Kbd>
                            ))}
                          </span>
                        ) : null}
                      </Cmdk.Item>
                    ))}
                </Cmdk.Group>
              ))}
            </Cmdk.List>
          </Cmdk>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
