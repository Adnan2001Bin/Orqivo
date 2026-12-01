import type { PermissionLevel, Task, TaskEvent } from '@orqivo/shared';
import {
  Avatar,
  Button,
  EmptyState,
  IconButton,
  Segmented,
  Select,
  Skeleton,
  Textarea,
  cn,
  toast,
} from '@orqivo/ui';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Check, Circle, Loader2, MessagesSquare, Mic, RotateCcw, Send, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  useAgent,
  useCancelTask,
  useRetryTask,
  useSendMessage,
  useTask,
  useTaskEvents,
  useWorkspace,
} from '@/client';
import { ChangesPanel } from '@/session/ChangesPanel';
import {
  buildTranscript,
  currentPlan,
  fmtDuration,
  fmtTokens,
  openQuestion,
  suggestions,
  terminalLines,
  totalUsage,
  type PlanItem,
} from '@/session/session-logic';
import { SessionList } from '@/session/SessionList';
import { TranscriptView } from '@/session/Transcript';
import { isActive } from '@/shell/live-counts';
import { TaskStatusChip, useNow } from '@/tasks/parts';

type View = 'chat' | 'terminal' | 'split';

export const Route = createFileRoute('/_app/tasks/$taskId')({
  staticData: {
    crumbs: (p) => [{ label: 'Tasks', to: '/tasks' }, { label: p.taskId ?? '' }],
    collapseNav: true,
    fullBleed: true,
  },
  validateSearch: (s: Record<string, unknown>): { view?: View } => ({
    view: s.view === 'terminal' || s.view === 'split' ? s.view : undefined,
  }),
  component: SessionPage,
});

/** The agent session: rich session list · conversation · changes. */
function SessionPage() {
  const { taskId } = Route.useParams();
  const task = useTask(taskId);

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] md:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_300px]">
      <div className="hidden min-h-0 md:flex md:flex-col">
        <SessionList currentId={taskId} />
      </div>
      {task.isError ? (
        <div className="p-6">
          <EmptyState
            icon={<MessagesSquare aria-hidden />}
            title={`No task ${taskId}`}
            description="It may have been removed, or the link is wrong."
            actions={
              <Button variant="primary" asChild>
                <Link to="/tasks">All tasks</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <Conversation key={taskId} taskId={taskId} task={task.data ?? null} />
      )}
      {task.data ? (
        <div className="hidden min-h-0 xl:flex xl:flex-col">
          <ChangesPanel task={task.data} />
        </div>
      ) : null}
    </div>
  );
}

function Conversation({ taskId, task: t }: { taskId: string; task: Task | null }) {
  const { view = 'chat' } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const events = useTaskEvents(taskId);
  const agent = useAgent(t?.agentId ?? '');
  const ws = useWorkspace(t?.workspaceId ?? '');
  const cancel = useCancelTask();
  const retry = useRetryTask();
  const now = useNow(1000);

  const list = events.data ?? [];
  const items = buildTranscript(list);
  const plan = currentPlan(list);
  const usage = totalUsage(list);
  const agentName = agent.data?.name ?? t?.agentId ?? 'Agent';
  const active = !!t && isActive(t);
  const waiting = !!openQuestion(items) || t?.status === 'needs_approval';

  const stop = () => {
    if (!t) return;
    cancel.mutate(t.id, {
      onSuccess: () => toast.success(`${t.id} stopped`),
      onError: (err) => toast.error('Could not stop the task', { description: String(err) }),
    });
  };
  const again = () => {
    if (!t) return;
    retry.mutate(t.id, {
      onSuccess: (next) => {
        toast.success(`${next.id} started`, { description: `Retry of ${t.id}` });
        void navigate({ to: '/tasks/$taskId', params: { taskId: next.id }, search: { view } });
      },
      onError: (err) => toast.error('Retry failed', { description: String(err) }),
    });
  };

  const started = t?.startedAt ? Date.parse(t.startedAt) : null;
  const ended = t?.endedAt ? Date.parse(t.endedAt) : null;
  const elapsed = started ? (ended ?? now) - started : 0;

  return (
    <section aria-label="Session" className="flex min-h-0 min-w-0 flex-col">
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-2.5">
        <Avatar name={agentName} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[14px] font-semibold">
            {t ? `${t.id} · ${t.title}` : taskId}
          </h1>
          <p className="truncate text-xs text-ink-2">
            {agentName} · {ws.data?.name ?? t?.workspaceId ?? '…'}
            {t?.step && active ? ` · ${t.step}` : ''}
          </p>
        </div>
        {t ? <TaskStatusChip status={t.status} /> : null}
        <Segmented
          size="sm"
          aria-label="Output view"
          value={view}
          onValueChange={(v) =>
            void navigate({ search: { view: v === 'chat' ? undefined : v }, replace: true })
          }
          options={[
            { value: 'chat', label: 'Chat' },
            { value: 'terminal', label: 'Terminal' },
            { value: 'split', label: 'Split' },
          ]}
        />
        {active ? (
          <Button variant="danger" size="sm" onClick={stop} disabled={cancel.isPending}>
            <Square aria-hidden />
            Stop
          </Button>
        ) : t ? (
          <Button variant="secondary" size="sm" onClick={again} disabled={retry.isPending}>
            <RotateCcw aria-hidden />
            Retry
          </Button>
        ) : null}
      </header>

      {plan ? <PlanBar plan={plan} /> : null}

      <div
        className={cn(
          'grid min-h-0 flex-1',
          view === 'split' ? 'grid-rows-[minmax(0,1fr)_200px]' : 'grid-rows-[minmax(0,1fr)]',
        )}
      >
        {view !== 'terminal' ? (
          <Stream deps={list.length}>
            {events.isPending || !t ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="ml-auto h-10 w-2/3" />
                <Skeleton className="h-16" />
              </div>
            ) : (
              <TranscriptView
                items={items}
                taskId={taskId}
                agentName={agentName}
                working={active && !waiting && t.status !== 'queued'}
              />
            )}
          </Stream>
        ) : null}
        {view !== 'chat' ? (
          <Terminal events={list} cwd={ws.data?.rootPath ?? '…'} agent={agentName} />
        ) : null}
      </div>

      {t ? (
        <footer className="flex flex-col gap-1.5 border-t border-line px-4 pb-2.5 pt-2">
          <Composer task={t} agentName={agentName} level={agent.data?.permissionLevel ?? null} />
          <p className="flex items-center gap-3 font-mono text-[10.5px] text-ink-2">
            <span>{started ? fmtDuration(elapsed) : 'not started'}</span>
            {usage ? (
              <span title="Estimate: billed to your own Anthropic account">
                in {fmtTokens(usage.inputTokens)} · out {fmtTokens(usage.outputTokens)} tokens · ≈$
                {usage.costUsdEstimate.toFixed(2)} (est.)
              </span>
            ) : null}
            <span className="flex-1" />
            <span>{ws.data?.rootPath}</span>
          </p>
        </footer>
      ) : null}
    </section>
  );
}

/** Keeps the newest item in view while you're at the bottom; leaves you alone when you scroll up. */
function Stream({ deps, children }: { deps: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const lastUser = useRef(0);
  const markUser = () => {
    lastUser.current = Date.now();
  };
  useEffect(() => {
    const el = ref.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [deps]);
  // cards that load after their event (approvals) grow the content later: follow them too
  useEffect(() => {
    const el = ref.current;
    const content = inner.current;
    if (!el || !content || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (pinned.current) el.scrollTop = el.scrollHeight;
    });
    ro.observe(content);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      // only the user's own scrolling (wheel, touch, keys, scrollbar) unpins; scrolls made by code
      // (ours, or focus moving into view) don't. Reaching the bottom pins again.
      onWheel={markUser}
      onTouchMove={markUser}
      onKeyDown={(e) => {
        if (['ArrowUp', 'PageUp', 'Home'].includes(e.key) && e.target === e.currentTarget)
          markUser();
      }}
      // the scrollbar itself (clicks on content don't count)
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) markUser();
      }}
      onScroll={(e) => {
        const el = e.currentTarget;
        const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        if (atBottom) pinned.current = true;
        else if (Date.now() - lastUser.current < 1000) pinned.current = false;
      }}
      className="min-h-0 overflow-y-auto px-5 py-4"
    >
      <div ref={inner} className="mx-auto max-w-[780px]">
        {children}
      </div>
    </div>
  );
}

function PlanBar({ plan }: { plan: PlanItem[] }) {
  const done = plan.filter((p) => p.status === 'done').length;
  return (
    <section
      aria-label="Plan"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-4 py-2 text-xs"
    >
      <span className="font-semibold">
        Plan {done}/{plan.length}
      </span>
      <ol className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {plan.map((p) => (
          <li
            key={p.text}
            data-status={p.status}
            className={cn(
              'flex items-center gap-1',
              p.status === 'done' && 'text-ink-2 line-through decoration-ink-2/40',
              p.status === 'in_progress' && 'font-semibold text-accent-ink',
              p.status === 'pending' && 'text-ink-2',
            )}
          >
            {p.status === 'done' ? (
              <Check className="size-3.5" aria-label="done" />
            ) : p.status === 'in_progress' ? (
              <Loader2 className="size-3.5 animate-spin" aria-label="in progress" />
            ) : (
              <Circle className="size-3" aria-label="to do" />
            )}
            {p.text}
          </li>
        ))}
      </ol>
    </section>
  );
}

function Terminal({ events, cwd, agent }: { events: TaskEvent[]; cwd: string; agent: string }) {
  const ref = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [events.length]);
  return (
    <pre
      ref={ref}
      aria-label="Terminal output"
      className="m-3 min-h-0 overflow-auto whitespace-pre-wrap break-words rounded-in border border-line bg-[#0c0d0c] p-3 font-mono text-[11.5px] leading-relaxed text-[#d6dbd4]"
    >
      {terminalLines(events, { cwd, agent }).join('\n')}
    </pre>
  );
}

const LEVEL_LABEL: Record<PermissionLevel, string> = {
  read_only: 'Read-only',
  assisted: 'Assisted',
  autonomous: 'Autonomous',
};

function Composer({
  task,
  agentName,
  level,
}: {
  task: Task;
  agentName: string;
  level: PermissionLevel | null;
}) {
  const send = useSendMessage();
  const [text, setText] = useState('');
  const [mode, setMode] = useState<PermissionLevel | null>(null);
  const ideas = suggestions(task);

  const submit = (value = text) => {
    const v = value.trim();
    if (!v) return;
    send.mutate(
      { taskId: task.id, text: v },
      {
        onSuccess: () => setText(''),
        onError: (err) => toast.error('Message not sent', { description: String(err) }),
      },
    );
  };

  return (
    <>
      {ideas.length ? (
        <div aria-label="Suggestions" role="group" className="flex flex-wrap gap-1.5">
          {ideas.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => submit(s)}
              className="cursor-pointer rounded-full border border-line bg-surface px-2.5 py-1 text-xs text-ink-2 hover:border-accent hover:text-ink"
            >
              {s} ↑
            </button>
          ))}
        </div>
      ) : null}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex flex-col gap-2 rounded-card border border-line bg-surface p-2.5"
      >
        <label className="flex flex-col">
          <span className="sr-only">Message {agentName}</span>
          <Textarea
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={`Message ${agentName}…   /command · @file · $skill`}
            className="min-h-12 border-0 bg-transparent px-1 focus-visible:ring-0"
          />
        </label>
        <div className="flex items-center gap-2">
          {level ? (
            <Select
              size="sm"
              aria-label="Permission mode"
              value={mode ?? level}
              onValueChange={(v) => {
                setMode(v as PermissionLevel);
                toast('Permission mode for this session (preview)', {
                  description: 'Session-level overrides arrive with the real runtime (C20).',
                });
              }}
              options={(['read_only', 'assisted', 'autonomous'] as const).map((l) => ({
                value: l,
                label: LEVEL_LABEL[l],
              }))}
            />
          ) : null}
          <span className="flex-1" />
          <IconButton
            label="Voice input"
            icon={<Mic />}
            variant="ghost"
            size="sm"
            onClick={() => toast('Voice input is coming later')}
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!text.trim() || send.isPending}
          >
            <Send aria-hidden />
            Send
          </Button>
        </div>
      </form>
    </>
  );
}
