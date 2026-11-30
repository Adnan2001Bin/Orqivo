import type { TaskEvent } from '@orqivo/shared';
import { Card, CardHeader, EmptyState, PageHeader, Skeleton } from '@orqivo/ui';
import { createFileRoute, Link } from '@tanstack/react-router';
import { MessagesSquare } from 'lucide-react';
import { useTask, useTaskEvents } from '@/client';
import { isActive } from '@/shell/live-counts';
import { TaskStatusChip } from '@/tasks/parts';

export const Route = createFileRoute('/_app/tasks/$taskId')({
  staticData: {
    crumbs: (p) => [{ label: 'Tasks', to: '/tasks' }, { label: p.taskId ?? '' }],
    collapseNav: true,
  },
  component: SessionPage,
});

/** One readable line per event (the structured chat view replaces this in C08). */
function line(e: TaskEvent): string | null {
  switch (e.type) {
    case 'message.user':
      return `You: ${e.text}`;
    case 'message.delta':
      return e.text;
    case 'tool.use':
      return `▸ ${e.tool} · ${e.summary}`;
    case 'tool.result':
      return `  ${e.ok ? '✓' : '✗'} ${e.summary}`;
    case 'file.changed':
      return `± ${e.path} (+${e.additions} −${e.deletions})`;
    case 'permission.request':
      return '⏸ Waiting for your approval (Inbox)';
    case 'question':
      return `? ${e.text}`;
    case 'question.answer':
      return `You answered: ${e.answer}`;
    case 'result':
      return '✓ Report ready';
    case 'error':
      return `✗ ${e.message}`;
    case 'status':
      return `· ${e.status.replace('_', ' ')}`;
    default:
      return null;
  }
}

/** Lines to show; streamed text chunks that follow each other become one line. */
function mergeDeltas(events: readonly TaskEvent[]) {
  const out: { e: TaskEvent; text: string }[] = [];
  for (const e of events) {
    const prev = out.at(-1);
    if (e.type === 'message.delta' && prev?.e.type === 'message.delta') {
      prev.text += e.text;
      continue;
    }
    const text = line(e);
    if (text) out.push({ e, text });
  }
  return out;
}

/** Session stub until C08: header + a live event log, so Home → session works end to end. */
function SessionPage() {
  const { taskId } = Route.useParams();
  const task = useTask(taskId);
  const events = useTaskEvents(taskId);
  const t = task.data;

  if (task.isError)
    return (
      <EmptyState
        icon={<MessagesSquare aria-hidden />}
        title={`No task ${taskId}`}
        description="It may have been removed, or the link is wrong."
        actions={<Link to="/tasks">All tasks</Link>}
      />
    );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={<MessagesSquare aria-hidden />}
        title={t ? `${t.id} · ${t.title}` : taskId}
        live={!!t && isActive(t)}
        status={t?.step ?? (t ? 'Session' : 'Loading…')}
        actions={t ? <TaskStatusChip status={t.status} /> : null}
      />
      <Card>
        <CardHeader
          as="h2"
          title="Session log"
          actions={<span className="text-xs text-ink-2">Full session view arrives in C08</span>}
        />
        {events.isPending ? (
          <Skeleton className="h-24" />
        ) : (
          <ol
            aria-label="Session events"
            aria-live="polite"
            className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto font-mono text-[12.5px]"
          >
            {mergeDeltas(events.data ?? []).map(({ e, text }) => (
              <li key={e.seq} data-type={e.type} className="whitespace-pre-wrap break-words">
                {text}
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}
