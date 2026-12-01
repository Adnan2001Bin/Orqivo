import type { Task } from '@orqivo/shared';
import { Button, Chip, Dialog, DialogContent, Input, toast } from '@orqivo/ui';
import {
  ChevronRight,
  GitBranch,
  GitCommitHorizontal,
  GitPullRequest,
  History,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import { useRevertChanges, useWorkspace } from '@/client';
import { isActive } from '@/shell/live-counts';
import { DiffView, FileStat } from './Transcript';

/** Right pane: checkpoint, (mock) pull request, changed files with diffs, revert, (mock) commit. */
export function ChangesPanel({ task }: { task: Task }) {
  const ws = useWorkspace(task.workspaceId);
  const revert = useRevertChanges();
  const [confirmAll, setConfirmAll] = useState(false);
  const [message, setMessage] = useState('');
  const files = task.changedFiles;
  const git = ws.data?.git ?? null;
  const busy = isActive(task);

  const doRevert = (path?: string) =>
    revert.mutate(
      { taskId: task.id, path },
      {
        onSuccess: () => toast.success(path ? `Reverted ${path}` : 'All changes reverted'),
        onError: (err) => toast.error('Revert failed', { description: String(err) }),
      },
    );

  return (
    <aside
      aria-label="Changes"
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto border-l border-line bg-surface px-3.5 py-3"
    >
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 font-display text-xs caps">Changes</h2>
        <span className="text-xs text-ink-2">{files.length}</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {git ? (
          <>
            <Chip>
              <GitBranch aria-hidden />
              {git.branch}
            </Chip>
            <Chip tone="teal" title="Orqivo saved a git checkpoint before this task could write">
              <History aria-hidden />
              Checkpoint before {task.id}
            </Chip>
          </>
        ) : (
          <Chip tone="warn" title="Not a git folder: Orqivo keeps file copies for revert instead">
            No git · file backups
          </Chip>
        )}
      </div>

      <section
        aria-label="Pull request"
        className="rounded-in border border-dashed border-line px-3 py-2.5 text-xs"
      >
        <p className="flex items-center gap-2 font-semibold">
          <GitPullRequest className="size-3.5 text-ink-2" aria-hidden />
          No pull request yet
        </p>
        <p className="mt-1 text-ink-2">Linked PRs and CI checks show here (GitHub, v1.x).</p>
      </section>

      {files.length === 0 ? (
        <p className="text-xs text-ink-2">
          {busy ? 'No files changed yet.' : 'This run changed no files.'}
        </p>
      ) : (
        <>
          <ul aria-label="Changed files" className="flex flex-col gap-1.5">
            {files.map((f) => (
              <li key={f.path} className="rounded-in border border-line">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 px-2.5 py-1.5 [&::-webkit-details-marker]:hidden">
                    <ChevronRight
                      className="size-3.5 flex-none text-ink-2 transition-transform group-open:rotate-90"
                      aria-hidden
                    />
                    <span
                      className="min-w-0 flex-1 truncate font-mono text-[11.5px]"
                      title={f.path}
                    >
                      {f.path}
                    </span>
                    <FileStat f={f} />
                  </summary>
                  <div className="flex flex-col gap-2 border-t border-line p-2">
                    {f.diff ? (
                      <DiffView diff={f.diff} label={`Diff of ${f.path}`} />
                    ) : (
                      <p className="text-xs text-ink-2">No diff recorded for this file.</p>
                    )}
                  </div>
                </details>
                <div className="flex justify-end border-t border-line px-2 py-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Revert ${f.path}`}
                    disabled={revert.isPending}
                    onClick={() => doRevert(f.path)}
                  >
                    <Undo2 aria-hidden />
                    Revert
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirmAll(true)}
            disabled={revert.isPending}
          >
            <Undo2 aria-hidden />
            Revert all
          </Button>

          <form
            className="flex flex-col gap-1.5 border-t border-line pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              toast.success('Committed (mock)', {
                description: `“${message.trim()}” · real git arrives in Phase 2`,
              });
              setMessage('');
            }}
          >
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Commit message
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={`${task.title} (${task.id})`}
                disabled={!git || busy}
              />
            </label>
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              disabled={!git || busy || !message.trim()}
            >
              <GitCommitHorizontal aria-hidden />
              Commit
            </Button>
          </form>
        </>
      )}

      <Dialog open={confirmAll} onOpenChange={setConfirmAll}>
        {confirmAll ? (
          <DialogContent
            title={`Revert all ${files.length} files?`}
            description={`They go back to the checkpoint taken before ${task.id}. The task and its log stay.`}
            footer={
              <>
                <Button variant="secondary" onClick={() => setConfirmAll(false)}>
                  Cancel
                </Button>
                <Button
                  variant="stop"
                  onClick={() => {
                    setConfirmAll(false);
                    doRevert();
                  }}
                >
                  Revert all
                </Button>
              </>
            }
          />
        ) : null}
      </Dialog>
    </aside>
  );
}
