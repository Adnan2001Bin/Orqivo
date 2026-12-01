// /dev/mock: a bare test page for the mock backend. Lists tasks and shows one task's live event
// stream with its question / approval controls, all through the client hooks (no mock imports).
// The real screens arrive in C04–C13; this page proves the data layer end to end.
import type { Task, TaskEvent } from '@orqivo/shared';
import {
  Button,
  Card,
  CardHeader,
  Chip,
  EmptyState,
  Kbd,
  PageHeader,
  StatusChip,
  type TaskStatus as ChipStatus,
} from '@orqivo/ui';
import { FlaskConical, ListTodo } from 'lucide-react';
import { useState } from 'react';
import {
  useAnswerQuestion,
  useApprovals,
  useCancelTask,
  useDecideApproval,
  useEntitlements,
  useRetryTask,
  useRuntimeStatus,
  useTask,
  useTaskEvents,
  useTasks,
} from '@/client';

const CHIP: Record<Task['status'], { status: ChipStatus; label?: string }> = {
  queued: { status: 'queued' },
  running: { status: 'running' },
  needs_approval: { status: 'needs_approval' },
  needs_input: { status: 'needs_approval', label: 'Needs input' },
  completed: { status: 'completed' },
  failed: { status: 'failed' },
  cancelled: { status: 'idle', label: 'Cancelled' },
};

export function TaskStatusChip({ status }: { status: Task['status'] }) {
  const c = CHIP[status];
  return <StatusChip status={c.status} label={c.label} />;
}

/** Group streamed deltas into messages; everything else is one line. */
function toLines(events: TaskEvent[]) {
  const lines: { key: string; kind: string; text: string }[] = [];
  for (const e of events) {
    const last = lines.at(-1);
    if (e.type === 'message.delta') {
      if (last?.kind === 'assistant') last.text += e.text;
      else lines.push({ key: `e${e.seq}`, kind: 'assistant', text: e.text });
      continue;
    }
    const text =
      e.type === 'message.user'
        ? e.text
        : e.type === 'tool.use'
          ? `→ ${e.tool}: ${e.summary}`
          : e.type === 'tool.result'
            ? `${e.ok ? '✓' : '✗'} ${e.summary}`
            : e.type === 'question'
              ? `? ${e.text}`
              : e.type === 'question.answer'
                ? `↳ ${e.answer}`
                : e.type === 'permission.request'
                  ? `Approval requested (${e.approvalId})`
                  : e.type === 'file.changed'
                    ? `${e.change} ${e.path} +${e.additions} −${e.deletions}`
                    : e.type === 'usage'
                      ? `${e.usage.inputTokens.toLocaleString('en')} in / ${e.usage.outputTokens.toLocaleString('en')} out tokens`
                      : e.type === 'result'
                        ? 'Result ready'
                        : e.type === 'error'
                          ? `Error: ${e.message}`
                          : e.type === 'plan'
                            ? `Plan: ${e.items.filter((i) => i.status === 'done').length}/${e.items.length} done`
                            : `Status: ${e.status}`;
    lines.push({ key: `e${e.seq}`, kind: e.type, text });
  }
  return lines;
}

function TaskDetail({ taskId }: { taskId: string }) {
  const task = useTask(taskId);
  const events = useTaskEvents(taskId);
  const pending = useApprovals({ status: 'pending' });
  const answer = useAnswerQuestion();
  const decide = useDecideApproval();
  const cancel = useCancelTask();
  const retry = useRetryTask();
  const t = task.data;
  if (!t) return <p className="text-ink-2">Loading…</p>;
  const evs = events.data ?? [];
  const question =
    t.status === 'needs_input' ? evs.filter((e) => e.type === 'question').at(-1) : undefined;
  const approval = pending.data?.find((a) => a.taskId === taskId);
  const live = !['completed', 'failed', 'cancelled'].includes(t.status);

  return (
    <Card className="flex min-h-0 flex-col gap-3" aria-label={`Task ${t.id}`}>
      <CardHeader
        title={`${t.id} · ${t.title}`}
        actions={
          <div className="flex items-center gap-2">
            <TaskStatusChip status={t.status} />
            {live ? (
              <Button size="sm" variant="danger" onClick={() => cancel.mutate(t.id)}>
                Cancel
              </Button>
            ) : (
              <Button size="sm" onClick={() => retry.mutate(t.id)}>
                Retry
              </Button>
            )}
          </div>
        }
        className="mb-0"
      />
      {t.step ? <p className="text-xs text-ink-2">{t.step}</p> : null}
      <ol
        aria-label="Events"
        className="flex max-h-[50vh] flex-col gap-1 overflow-y-auto rounded-in bg-bg p-3 font-mono text-xs"
      >
        {toLines(evs).map((l) => (
          <li
            key={l.key}
            data-kind={l.kind}
            className={l.kind === 'assistant' ? 'font-sans text-[13px] text-ink' : 'text-ink-2'}
          >
            {l.text}
          </li>
        ))}
      </ol>
      {question?.type === 'question' ? (
        <div
          role="group"
          aria-label="Question"
          className="flex flex-col gap-2 rounded-in border border-line p-3"
        >
          <p className="font-semibold">{question.text}</p>
          <div className="flex gap-2">
            {question.options.map((o) => (
              <Button
                key={o}
                size="sm"
                variant="primary"
                onClick={() =>
                  answer.mutate({ taskId, questionId: question.questionId, answer: o })
                }
              >
                {o}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
      {approval ? (
        <div
          role="group"
          aria-label="Approval"
          className="flex flex-col gap-2 rounded-in border border-warn/50 p-3"
        >
          <p className="font-semibold">{approval.title}</p>
          <p className="text-xs text-ink-2">{approval.reason}</p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="ok"
              onClick={() => decide.mutate({ id: approval.id, decision: { decision: 'approve' } })}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() =>
                decide.mutate({ id: approval.id, decision: { decision: 'deny', note: 'Not now' } })
              }
            >
              Deny
            </Button>
          </div>
        </div>
      ) : null}
      {t.result ? (
        <pre
          aria-label="Result"
          className="whitespace-pre-wrap rounded-in border border-line p-3 font-sans text-[13px]"
        >
          {t.result}
        </pre>
      ) : null}
      {t.changedFiles.length ? (
        <ul aria-label="Changed files" className="flex flex-wrap gap-1.5">
          {t.changedFiles.map((f) => (
            <li key={f.path}>
              <Chip tone="accent">{f.path}</Chip>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}

export function MockPlayground() {
  const tasks = useTasks();
  const runtime = useRuntimeStatus();
  const ent = useEntitlements();
  const [selected, setSelected] = useState<string | null>(null);
  const list = tasks.data ?? [];
  const current = selected ?? list[0]?.id ?? null;

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-5 p-6">
      <PageHeader
        icon={<FlaskConical />}
        title="Mock playground"
        status={
          <>
            Runtime: {runtime.data?.state ?? '…'} · Plan: {ent.data?.plan ?? '…'} · open the dev
            panel with <Kbd>Ctrl Shift D</Kbd>
          </>
        }
      />
      <div className="grid min-h-0 gap-4 md:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="flex flex-col gap-1 p-2">
          <h2 className="px-2 pt-1 pb-2 text-xs font-semibold text-ink-2">Tasks ({list.length})</h2>
          <ul aria-label="Tasks" className="flex flex-col gap-0.5">
            {list.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  aria-current={t.id === current ? 'true' : undefined}
                  onClick={() => setSelected(t.id)}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-in px-2 py-1.5 text-left text-[13px] hover:bg-surface-2 aria-[current=true]:bg-accent/12"
                >
                  <span className="w-12 flex-none font-mono text-xs text-ink-2">{t.id}</span>
                  <span className="min-w-0 flex-1 truncate">{t.title}</span>
                  <TaskStatusChip status={t.status} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
        {current ? (
          <TaskDetail key={current} taskId={current} />
        ) : (
          <EmptyState
            icon={<ListTodo />}
            title="No tasks"
            description="Run a scenario from the dev panel."
          />
        )}
      </div>
    </div>
  );
}
