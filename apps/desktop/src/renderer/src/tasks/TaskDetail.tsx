import type { Task } from '@orqivo/shared';
import { Button, Chip, cn, Sheet, SheetContent, Skeleton, toast } from '@orqivo/ui';
import { Link } from '@tanstack/react-router';
import {
  CircleAlert,
  Download,
  FileText,
  MessagesSquare,
  RotateCcw,
  ShieldCheck,
  Square,
  UserCog,
} from 'lucide-react';
import {
  useAgents,
  useCancelTask,
  useRetryTask,
  useSetFolderAccess,
  useTask,
  useTaskEvents,
  useWorkspaces,
} from '@/client';
import { isActive } from '@/shell/live-counts';
import { PriorityBars, TaskStatusChip, useNow } from './parts';
import {
  commandsRun,
  downloadText,
  duration,
  explainFailure,
  timeline,
  type FailureFix,
} from './task-logic';

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

/** Right-hand drawer with a task's timeline, failure reason + fixes, artifacts and actions. */
export function TaskDetailSheet({
  taskId,
  onOpenTask,
  onClose,
}: {
  taskId: string | null;
  /** Switch the drawer to another task (after Retry). */
  onOpenTask: (id: string) => void;
  onClose: () => void;
}) {
  const task = useTask(taskId);
  const t = task.data;
  return (
    <Sheet open={!!taskId} onOpenChange={(o) => !o && onClose()}>
      {taskId ? (
        <SheetContent
          title={t ? `${t.id} · ${t.title}` : taskId}
          description={t ? <TaskMeta task={t} /> : 'Loading…'}
          className="w-[min(460px,100vw)]"
          aria-label={`Task ${taskId}`}
          footer={t ? <TaskActions task={t} onOpenTask={onOpenTask} /> : undefined}
        >
          {t ? (
            <TaskDetailBody task={t} />
          ) : task.isError ? (
            <p className="text-[13px] text-bad-ink">This task could not be loaded.</p>
          ) : (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          )}
        </SheetContent>
      ) : null}
    </Sheet>
  );
}

function TaskMeta({ task }: { task: Task }) {
  const agents = useAgents();
  const workspaces = useWorkspaces();
  const agent = agents.data?.find((a) => a.id === task.agentId);
  const ws = workspaces.data?.find((w) => w.id === task.workspaceId);
  const trigger =
    task.trigger === 'manual'
      ? 'Manual'
      : `${task.trigger === 'schedule' ? 'Schedule' : 'Workflow'} “${task.triggerLabel ?? ''}”`;
  return (
    <span>
      {agent?.name ?? task.agentId} · {ws?.name ?? task.workspaceId} · {trigger}
    </span>
  );
}

function TaskDetailBody({ task }: { task: Task }) {
  const events = useTaskEvents(task.id);
  const workspaces = useWorkspaces();
  const ws = workspaces.data?.find((w) => w.id === task.workspaceId);
  const now = useNow(1000);
  const evs = events.data ?? [];
  const steps = timeline(evs);
  const failure = explainFailure(task, evs, ws);
  const commands = commandsRun(evs);
  const took = duration(task, now);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <TaskStatusChip status={task.status} />
        <PriorityBars priority={task.priority} />
        {took ? <span className="text-xs text-ink-2">{took}</span> : null}
        {task.usage ? (
          <span className="text-xs text-ink-2">
            ≈ ${task.usage.costUsdEstimate.toFixed(2)} on your Claude account
          </span>
        ) : null}
      </div>
      {task.step && isActive(task) ? (
        <p className="text-[13px] text-ink-2">Now: {task.step}</p>
      ) : null}

      <section aria-label="Timeline" className="flex flex-col gap-2">
        <h3 className="font-display text-xs caps">Timeline</h3>
        {events.isPending ? (
          <Skeleton className="h-16" />
        ) : steps.length === 0 ? (
          <p className="text-[13px] text-ink-2">
            {task.status === 'queued' ? 'Not started yet.' : 'No steps recorded.'}
          </p>
        ) : (
          <ol className="flex flex-col gap-1.5">
            {steps.map((s) => (
              <li key={s.seq} className="flex items-start gap-2 text-[13px]">
                <span className="w-[62px] flex-none font-mono text-[11.5px] leading-5 text-ink-2">
                  {fmtTime(s.at)}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'mt-[7px] size-2 flex-none rounded-full',
                    s.tone === 'ok' && 'bg-ok',
                    s.tone === 'bad' && 'bg-bad',
                    s.tone === 'warn' && 'bg-warn',
                    s.tone === 'neutral' && 'bg-ink-2/50',
                  )}
                />
                <span className={cn('min-w-0 break-words', s.tone === 'bad' ? 'text-bad-ink' : '')}>
                  {s.text}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {failure ? (
        <section
          aria-label="Why it failed"
          className="flex flex-col gap-2 rounded-in border border-bad/45 bg-bad/7 p-3"
        >
          <h3 className="flex items-center gap-1.5 text-[13px] font-semibold">
            <CircleAlert className="size-4 text-bad-ink" aria-hidden />
            Why it failed
          </h3>
          <p className="text-[13px] text-ink-2">{failure.reason}</p>
          {failure.fixes.length ? (
            <div className="flex flex-wrap gap-2">
              {failure.fixes.map((f) => (
                <FixButton key={f.kind} fix={f} />
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      <section aria-label="Artifacts" className="flex flex-col gap-2">
        <h3 className="font-display text-xs caps">Artifacts</h3>
        <div className="flex flex-wrap gap-1.5">
          <Chip>
            {task.changedFiles.length} file{task.changedFiles.length === 1 ? '' : 's'} changed
          </Chip>
          <Chip>
            {commands.length} command{commands.length === 1 ? '' : 's'}
          </Chip>
          {task.result ? <Chip tone="ok">Report</Chip> : null}
        </div>
        {task.changedFiles.length ? (
          <ul aria-label="Changed files" className="flex flex-col gap-1 text-[12.5px]">
            {task.changedFiles.map((f) => (
              <li key={f.path} className="flex items-center gap-2">
                <FileText className="size-3.5 flex-none text-ink-2" aria-hidden />
                <span className="min-w-0 flex-1 truncate font-mono">{f.path}</span>
                <span className="text-ok-ink">+{f.additions}</span>
                <span className="text-bad-ink">−{f.deletions}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {task.result ? (
          <div
            aria-label="Report"
            className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-in border border-line bg-surface-2 p-3 text-[12.5px]"
          >
            {task.result}
          </div>
        ) : null}
      </section>
    </div>
  );
}

/** Footer: Retry · Cancel · Open session · Export report. */
function TaskActions({ task, onOpenTask }: { task: Task; onOpenTask: (id: string) => void }) {
  const retry = useRetryTask();
  const cancel = useCancelTask();
  const canRetry =
    task.status === 'failed' || task.status === 'cancelled' || task.status === 'completed';
  const doRetry = () =>
    retry.mutate(task.id, {
      onSuccess: (t) => {
        toast.success(`${t.id} started`, { description: `Retry of ${task.id}` });
        onOpenTask(t.id);
      },
      onError: (err) => toast.error('Could not retry', { description: String(err) }),
    });
  return (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      {canRetry ? (
        <Button variant="primary" size="sm" onClick={doRetry} disabled={retry.isPending}>
          <RotateCcw aria-hidden />
          {retry.isPending ? 'Retrying…' : 'Retry'}
        </Button>
      ) : null}
      {isActive(task) ? (
        <Button
          variant="danger"
          size="sm"
          onClick={() => cancel.mutate(task.id)}
          disabled={cancel.isPending}
        >
          <Square aria-hidden />
          Cancel
        </Button>
      ) : null}
      <Button asChild size="sm">
        <Link to="/tasks/$taskId" params={{ taskId: task.id }}>
          <MessagesSquare aria-hidden />
          Open session
        </Link>
      </Button>
      {task.result ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            downloadText(
              `${task.id}-report.md`,
              `# ${task.id} · ${task.title}\n\n${task.result}\n`,
              'text/markdown',
            )
          }
        >
          <Download aria-hidden />
          Export report
        </Button>
      ) : null}
    </div>
  );
}

function FixButton({ fix }: { fix: FailureFix }) {
  const setAccess = useSetFolderAccess();
  const agents = useAgents();
  if (fix.kind === 'edit_agent') {
    const name = agents.data?.find((a) => a.id === fix.agentId)?.name ?? 'agent';
    return (
      <Button asChild variant="ghost" size="sm">
        <Link to="/agents/$agentId" params={{ agentId: fix.agentId }}>
          <UserCog aria-hidden />
          Edit {name}
        </Link>
      </Button>
    );
  }
  if (fix.granted) {
    return (
      <Chip tone="ok">
        <ShieldCheck aria-hidden />
        Write access to {fix.folder} granted · Retry now
      </Chip>
    );
  }
  return (
    <Button
      size="sm"
      disabled={setAccess.isPending}
      onClick={() =>
        setAccess.mutate(
          { workspaceId: fix.workspaceId, path: fix.folder, access: 'write' },
          {
            onSuccess: () =>
              toast.success(`Write access to ${fix.folder} granted`, {
                description: 'Change it any time in Workspaces.',
              }),
            onError: (err) => toast.error('Could not change access', { description: String(err) }),
          },
        )
      }
    >
      <ShieldCheck aria-hidden />
      Grant write access to {fix.folder}
    </Button>
  );
}
