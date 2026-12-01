import type { FolderAccess, PermissionLevel } from '@orqivo/shared';
import { Chip, Segmented, Skeleton, toast } from '@orqivo/ui';
import { Link } from '@tanstack/react-router';
import { Folder, FolderRoot, Lock } from 'lucide-react';
import { useSettings, useSetFolderAccess, useWorkspace } from '@/client';
import { accessRows } from './agent-logic';

const OPTIONS: ReadonlyArray<{ value: FolderAccess; label: string }> = [
  { value: 'none', label: 'None' },
  { value: 'read', label: 'Read' },
  { value: 'write', label: 'Write' },
];

/**
 * Per-folder None / Read / Write for one workspace. Access belongs to the workspace (every agent in
 * it gets the same folders); protected paths are locked at None and can't be granted.
 */
export function AccessTree({
  workspaceId,
  level,
}: {
  workspaceId: string;
  /** The agent being edited; omit outside the builder (onboarding, workspaces). */
  level?: PermissionLevel;
}) {
  const ws = useWorkspace(workspaceId);
  const settings = useSettings();
  const setAccess = useSetFolderAccess();

  if (!ws.data || !settings.data)
    return (
      <div className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-8" />
        ))}
      </div>
    );

  const rows = accessRows(ws.data, settings.data.security.protectedPaths);
  const change = (path: string, access: FolderAccess) =>
    setAccess.mutate(
      { workspaceId, path, access },
      {
        onSuccess: () => toast.success(`${path}: ${access === 'none' ? 'no access' : access}`),
        onError: (err) => toast.error('Access not changed', { description: String(err) }),
      },
    );

  return (
    <div className="flex flex-col gap-2">
      <ul aria-label={`Folder access in ${ws.data.name}`} className="flex flex-col">
        <li className="flex items-center gap-2 py-1.5 text-[13px]">
          <FolderRoot className="size-4 flex-none text-ink-2" aria-hidden />
          <span className="min-w-0 flex-1 truncate font-mono text-xs">{ws.data.rootPath}</span>
          <span className="text-xs text-ink-2">workspace root</span>
        </li>
        {rows.map((r) => (
          <li
            key={r.path}
            data-path={r.path}
            className="flex items-center gap-2 border-t border-line py-1.5 pl-5 text-[13px]"
          >
            {r.locked ? (
              <Lock className="size-4 flex-none text-bad-ink" aria-hidden />
            ) : (
              <Folder className="size-4 flex-none text-ink-2" aria-hidden />
            )}
            <span className="min-w-0 flex-1 truncate font-mono text-xs">{r.path}</span>
            {r.locked ? (
              <Chip tone="bad" title="Protected paths can never be granted (Settings › Security)">
                None · protected
              </Chip>
            ) : (
              <Segmented
                size="sm"
                aria-label={`Access to ${r.path}`}
                value={r.access}
                onValueChange={(v) => change(r.path, v)}
                options={OPTIONS}
              />
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-2">
        Folder access belongs to the workspace and applies to every agent in it. Changes save right
        away. Folders not listed are off limits.{' '}
        <Link to="/settings/security" className="underline hover:text-ink">
          Protected paths
        </Link>{' '}
        stay locked for every agent.
      </p>
      {level === 'read_only' ? (
        <p className="text-xs text-teal-ink">
          This agent is Read-only: it only reads, even in Write folders.
        </p>
      ) : null}
    </div>
  );
}
