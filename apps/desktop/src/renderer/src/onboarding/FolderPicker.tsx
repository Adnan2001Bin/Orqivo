// Folder picker with a lazy tree (mock of the native folder dialog). Used by onboarding and the
// Workspaces “Add folder” action.
import { Button, cn, Skeleton } from '@orqivo/ui';
import { ChevronRight, Folder, FolderOpen, Home } from 'lucide-react';
import { useState } from 'react';
import { useFolderListing } from '@/client';

export function FolderPicker({
  selected,
  onSelect,
  className,
}: {
  selected: string | null;
  onSelect: (path: string) => void;
  className?: string;
}) {
  const home = useFolderListing(null);
  return (
    <div
      className={cn('max-h-[280px] overflow-y-auto rounded-in border border-line p-1.5', className)}
    >
      {home.isPending ? (
        <Skeleton className="h-24" />
      ) : home.isError ? (
        <p className="p-2 text-xs text-bad-ink">Couldn’t read your folders.</p>
      ) : (
        <ul aria-label="Folders">
          <li className="list-none">
            <div className="flex items-center gap-1.5 px-1.5 py-1 font-mono text-xs text-ink-2">
              <Home className="size-3.5" aria-hidden />
              {home.data.path}
            </div>
            <ul>
              {home.data.entries.map((e) => (
                <FolderNode
                  key={e.path}
                  name={e.name}
                  path={e.path}
                  hasChildren={e.hasChildren}
                  depth={1}
                  selected={selected}
                  onSelect={onSelect}
                  // open the projects folder: that's where most people keep code
                  defaultOpen={e.name === 'projects'}
                />
              ))}
            </ul>
          </li>
        </ul>
      )}
    </div>
  );
}

function FolderNode({
  name,
  path,
  hasChildren,
  depth,
  selected,
  onSelect,
  defaultOpen = false,
}: {
  name: string;
  path: string;
  hasChildren: boolean;
  depth: number;
  selected: string | null;
  onSelect: (path: string) => void;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const children = useFolderListing(path, open && hasChildren);
  const isSelected = selected === path;
  const hidden = name.startsWith('.');
  return (
    <li className="list-none">
      <div
        className={cn(
          'flex items-center gap-1 rounded-in pr-1.5',
          isSelected ? 'bg-accent/14 text-ink' : 'hover:bg-surface-2',
        )}
        style={{ paddingLeft: depth * 14 }}
      >
        {hasChildren ? (
          <button
            type="button"
            aria-label={`Show folders in ${name}`}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="grid size-6 flex-none cursor-pointer place-items-center rounded-in text-ink-2 hover:text-ink"
          >
            <ChevronRight
              className={cn('size-3.5 transition-transform', open && 'rotate-90')}
              aria-hidden
            />
          </button>
        ) : (
          <span className="size-6 flex-none" />
        )}
        <button
          type="button"
          disabled={hidden}
          aria-pressed={isSelected}
          onClick={() => onSelect(path)}
          onDoubleClick={() => hasChildren && setOpen((o) => !o)}
          className={cn(
            'flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 py-1 text-left text-[13px] disabled:cursor-default disabled:text-ink-2',
            isSelected && 'font-semibold',
          )}
        >
          {open ? (
            <FolderOpen className="size-4 flex-none text-c1" aria-hidden />
          ) : (
            <Folder className="size-4 flex-none text-ink-2" aria-hidden />
          )}
          <span className="truncate">{name}</span>
        </button>
      </div>
      {open && hasChildren ? (
        children.isPending ? (
          <Skeleton className="my-1 h-6" style={{ marginLeft: (depth + 1) * 14 }} />
        ) : children.data ? (
          <ul>
            {children.data.entries.map((e) => (
              <FolderNode
                key={e.path}
                name={e.name}
                path={e.path}
                hasChildren={e.hasChildren}
                depth={depth + 1}
                selected={selected}
                onSelect={onSelect}
              />
            ))}
          </ul>
        ) : null
      ) : null}
    </li>
  );
}

/** The picked path, with the button that turns it into a workspace. */
export function PickedFolder({
  path,
  busy,
  onUse,
  label = 'Use this folder',
}: {
  path: string | null;
  busy: boolean;
  onUse: () => void;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="min-w-0 flex-1 truncate font-mono text-xs text-ink-2">
        {path ?? 'No folder selected'}
      </span>
      <Button variant="primary" size="sm" disabled={!path || busy} onClick={onUse}>
        {busy ? 'Adding…' : label}
      </Button>
    </div>
  );
}
