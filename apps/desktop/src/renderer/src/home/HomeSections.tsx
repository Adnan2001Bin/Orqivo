import type { Agent, AuditEntry, Task } from '@orqivo/shared';
import {
  Avatar,
  Button,
  Card,
  CardHeader,
  cn,
  EmptyState,
  KpiCard,
  LiveDot,
  Select,
  Skeleton,
  Textarea,
  toast,
} from '@orqivo/ui';
import { Link, useNavigate } from '@tanstack/react-router';
import { Bot, CornerDownLeft, Inbox, Play, Sparkles, Store, Workflow } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import {
  useAgents,
  useApprovals,
  useAuditLog,
  useCancelTask,
  useCreateTask,
  useEventStream,
  useTasks,
  useWorkspaces,
} from '@/client';
import { useNewTask } from '@/shell/new-task';
import { timeAgo } from '@/shell/NotificationCenter';
import { useWorkspaceScope } from '@/shell/workspace-scope';
import { TaskStatusChip, useNow } from '@/tasks/parts';
import {
  activeRows,
  activityFromEvent,
  pushActivity,
  type ActivityItem,
  type HomeKpis,
} from '@/tasks/task-logic';

/* ---------------- composer ---------------- */

/** Ask an agent: prompt + agent + workspace → createTask → open its session. */
export function Composer() {
  const agents = useAgents();
  const workspaces = useWorkspaces();
  const { workspaceId: scoped } = useWorkspaceScope();
  const create = useCreateTask();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [agentPick, setAgentPick] = useState('');
  const [wsPick, setWsPick] = useState('');

  const list = agents.data ?? [];
  const agentId = agentPick || list[0]?.id || '';
  const agent = list.find((a) => a.id === agentId);
  const workspaceId = wsPick || scoped || agent?.workspaceIds[0] || workspaces.data?.[0]?.id || '';
  const ready = !!(agentId && workspaceId && prompt.trim()) && !create.isPending;

  const run = () => {
    if (!ready) return;
    create.mutate(
      { agentId, workspaceId, prompt: prompt.trim() },
      {
        onSuccess: (task) => {
          setPrompt('');
          toast.success(`${task.id} started`, { description: task.title });
          void navigate({ to: '/tasks/$taskId', params: { taskId: task.id } });
        },
        onError: (err) => toast.error('Could not start the task', { description: String(err) }),
      },
    );
  };

  return (
    <Card className="flex flex-col gap-2.5 p-3">
      <form
        aria-label="Ask an agent"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
        className="flex flex-col gap-2.5"
      >
        <div className="relative">
          <Sparkles
            className="pointer-events-none absolute left-3 top-2.5 size-4 text-accent-ink"
            aria-hidden
          />
          <Textarea
            aria-label="What should your agent do?"
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                run();
              }
            }}
            placeholder="Ask an agent… e.g. “Analyze my furniture e-commerce project and list the 5 most important improvements”"
            className="min-h-[64px] resize-none pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            size="sm"
            aria-label="Agent"
            value={agentId}
            onValueChange={(v) => {
              setAgentPick(v);
              // keep the workspace if the new agent can use it, else take the agent's first one
              const a = list.find((x) => x.id === v);
              if (a && !scoped && !a.workspaceIds.includes(workspaceId))
                setWsPick(a.workspaceIds[0] ?? '');
            }}
            placeholder="Agent"
            options={list.map((a) => ({ value: a.id, label: a.name }))}
          />
          <Select
            size="sm"
            aria-label="Workspace"
            value={workspaceId}
            onValueChange={setWsPick}
            placeholder="Workspace"
            options={(workspaces.data ?? []).map((w) => ({ value: w.id, label: w.name }))}
          />
          {agent ? (
            <span className="hidden truncate text-xs text-ink-2 md:inline">{agent.role}</span>
          ) : null}
          <span className="flex-1" />
          <span className="hidden items-center gap-1 text-xs text-ink-2 sm:inline-flex">
            <CornerDownLeft className="size-3" aria-hidden /> Enter to run · Shift+Enter new line
          </span>
          <Button type="submit" variant="primary" disabled={!ready}>
            <Play aria-hidden />
            {create.isPending ? 'Starting…' : 'Run'}
          </Button>
        </div>
      </form>
    </Card>
  );
}

/* ---------------- quick-create tiles ---------------- */

function Tile({
  icon,
  title,
  hint,
  ...rest
}: { icon: ReactNode; title: string; hint: string } & (
  | { to: '/agents/new' | '/workflows' | '/marketplace'; onClick?: never }
  | { onClick: () => void; to?: never }
)) {
  const cls =
    'flex min-w-0 cursor-pointer items-center gap-3 rounded-card border border-line bg-surface px-3.5 py-3 text-left transition-colors hover:border-accent/60 hover:bg-surface-2';
  const body = (
    <>
      <span className="grid size-9 flex-none place-items-center rounded-in bg-accent/15 text-accent-ink [&_svg]:size-4.5">
        {icon}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[13px] font-semibold">{title}</span>
        <span className="truncate text-xs text-ink-2">{hint}</span>
      </span>
    </>
  );
  return rest.to ? (
    <Link to={rest.to} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={rest.onClick} className={cls}>
      {body}
    </button>
  );
}

export function QuickTiles() {
  const { openNewTask } = useNewTask();
  return (
    <nav aria-label="Quick create" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Tile
        icon={<Sparkles aria-hidden />}
        title="New task"
        hint="Ask any agent"
        onClick={openNewTask}
      />
      <Tile
        icon={<Bot aria-hidden />}
        title="New agent"
        hint="Blank or template"
        to="/agents/new"
      />
      <Tile
        icon={<Workflow aria-hidden />}
        title="New workflow"
        hint="Chain agents"
        to="/workflows"
      />
      <Tile
        icon={<Store aria-hidden />}
        title="Install a team"
        hint="From marketplace"
        to="/marketplace"
      />
    </nav>
  );
}

/* ---------------- KPIs ---------------- */

function KpiLink({
  status,
  label,
  children,
}: {
  status: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <Link
      to="/tasks"
      search={{ status }}
      aria-label={label}
      className="block rounded-card outline-none transition-transform hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-accent"
    >
      {children}
    </Link>
  );
}

export function KpiRow({ kpis, agentName }: { kpis: HomeKpis; agentName: (id: string) => string }) {
  const now = useNow();
  const delta = kpis.completedToday - kpis.completedYesterday;
  const uniq = (list: Task[]) => [...new Set(list.map((t) => agentName(t.agentId)))];
  const short = (list: string[]) =>
    list.length === 0
      ? ''
      : list.length <= 2
        ? list.join(', ')
        : `${list.slice(0, 2).join(', ')} +${list.length - 2}`;
  return (
    <section aria-label="Headline numbers" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <KpiLink status="running" label={`Running: ${kpis.running.length}. Show running tasks`}>
        <KpiCard
          title="Running"
          value={kpis.running.length}
          caption={short(uniq(kpis.running)) || 'Nothing running'}
        />
      </KpiLink>
      <KpiLink
        status="needs_you"
        label={`Needs you: ${kpis.needsYou.length}. Show tasks waiting on you`}
      >
        <KpiCard
          title="Needs you"
          value={kpis.needsYou.length}
          trend={kpis.needsYou.length ? 'bad' : 'muted'}
          caption={
            kpis.oldestPending
              ? `oldest ${timeAgo(kpis.oldestPending.createdAt, now).replace(' ago', '')}`
              : kpis.needsYou.length
                ? 'answers waiting'
                : 'All clear'
          }
        />
      </KpiLink>
      <KpiLink status="done" label={`Completed today: ${kpis.completedToday}. Show done tasks`}>
        <KpiCard
          title="Completed today"
          value={kpis.completedToday}
          trend={delta > 0 ? 'good' : 'muted'}
          caption={`${delta >= 0 ? '↑' : '↓'} ${Math.abs(delta)} vs yesterday`}
        />
      </KpiLink>
      <KpiLink status="failed" label={`Failed today: ${kpis.failed.length}. Show failed tasks`}>
        <KpiCard
          title="Failed"
          value={kpis.failed.length}
          trend={kpis.failed.length ? 'bad' : 'muted'}
          caption={short(uniq(kpis.failed)) || 'No failures today'}
        />
      </KpiLink>
    </section>
  );
}

/* ---------------- active agents ---------------- */

export function ActiveAgents({
  tasks,
  agents,
  loading,
}: {
  tasks: readonly Task[];
  agents: readonly Agent[];
  loading: boolean;
}) {
  const workspaces = useWorkspaces();
  const cancel = useCancelTask();
  const rows = activeRows(tasks);
  const agentById = new Map(agents.map((a) => [a.id, a]));
  const wsName = (id: string) => workspaces.data?.find((w) => w.id === id)?.name ?? id;

  return (
    <Card className="flex min-w-0 flex-col">
      <CardHeader
        as="h2"
        title="Active agents"
        actions={
          <Button asChild variant="ghost" size="sm">
            <Link to="/agents">All agents</Link>
          </Button>
        }
      />
      {loading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </div>
      ) : rows.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-ink-2">
          No agent is working right now. Ask one above.
        </p>
      ) : (
        <div className="-mx-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[13px]" aria-label="Active agents">
            <thead>
              <tr className="border-b border-line text-xs text-ink-2">
                <th className="px-4 pb-2 font-medium">Agent · workspace</th>
                <th className="px-2 pb-2 font-medium">Status</th>
                <th className="px-2 pb-2 font-medium">Now</th>
                <th className="px-4 pb-2">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const agent = agentById.get(t.agentId);
                const name = agent?.name ?? t.agentId;
                return (
                  <tr key={t.id} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar name={name} size="sm" />
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate font-semibold">{name}</span>
                          <span className="truncate text-xs text-ink-2">
                            {wsName(t.workspaceId)} · {t.id}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      <TaskStatusChip status={t.status} />
                    </td>
                    <td className="max-w-[220px] truncate px-2 py-2 text-xs text-ink-2">
                      {t.step ?? t.title}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {t.status === 'running' ? (
                        <Button
                          variant="danger"
                          size="sm"
                          aria-label={`Stop ${t.id}`}
                          onClick={() =>
                            cancel.mutate(t.id, {
                              onSuccess: () => toast(`Stopped ${t.id}`),
                            })
                          }
                        >
                          Stop
                        </Button>
                      ) : (
                        <Button asChild variant="ghost" size="sm">
                          <Link
                            to="/tasks/$taskId"
                            params={{ taskId: t.id }}
                            aria-label={`Open ${t.id}`}
                          >
                            Open
                          </Link>
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* ---------------- needs you ---------------- */

export function NeedsYou({
  tasks,
  agentName,
}: {
  tasks: readonly Task[];
  agentName: (id: string) => string;
}) {
  const approvals = useApprovals({ status: 'pending' });
  const now = useNow();
  const pending = [...(approvals.data ?? [])].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const questions = tasks.filter((t) => t.status === 'needs_input');
  const total = pending.length + questions.length;
  return (
    <Card className="flex min-w-0 flex-col">
      <CardHeader
        as="h2"
        title={`Needs you${total ? ` · ${total}` : ''}`}
        actions={
          <Button asChild variant="ghost" size="sm">
            <Link to="/inbox">
              <Inbox aria-hidden />
              Inbox
            </Link>
          </Button>
        }
      />
      {approvals.isPending ? (
        <Skeleton className="h-14" />
      ) : total === 0 ? (
        <p className="py-4 text-center text-[13px] text-ink-2">Nothing waiting on you.</p>
      ) : (
        <ul aria-label="Needs you" className="flex max-h-[260px] flex-col gap-2 overflow-y-auto">
          {questions.map((t) => (
            <NeedsItem
              key={t.id}
              who={agentName(t.agentId)}
              title={t.step ?? `Question on ${t.title}`}
              meta={`${t.id} · question`}
              action={
                <Button asChild size="sm">
                  <Link to="/tasks/$taskId" params={{ taskId: t.id }}>
                    Answer
                  </Link>
                </Button>
              }
            />
          ))}
          {pending.map((a) => (
            <NeedsItem
              key={a.id}
              who={a.agentId ? agentName(a.agentId) : 'Workflow'}
              title={a.title}
              meta={`${a.taskId ?? 'workflow'} · ${timeAgo(a.createdAt, now)}`}
              risk={a.risk}
              action={
                <Button asChild size="sm">
                  <Link to="/inbox/$approvalId" params={{ approvalId: a.id }}>
                    Review
                  </Link>
                </Button>
              }
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

function NeedsItem({
  who,
  title,
  meta,
  risk,
  action,
}: {
  who: string;
  title: string;
  meta: string;
  risk?: 'low' | 'medium' | 'high';
  action: ReactNode;
}) {
  return (
    <li className="flex items-center gap-2.5 rounded-in border border-line bg-surface-2 px-3 py-2">
      <Avatar name={who} size="sm" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px] font-semibold">{title}</span>
        <span className="truncate text-xs text-ink-2">
          {who} · {meta}
          {risk === 'high' ? <span className="text-bad-ink"> · high risk</span> : null}
        </span>
      </div>
      {action}
    </li>
  );
}

/* ---------------- live activity ---------------- */

const TONE_DOT: Record<ActivityItem['tone'], string> = {
  ok: 'bg-ok',
  bad: 'bg-bad',
  warn: 'bg-warn',
  info: 'bg-info',
  neutral: 'bg-ink-2/50',
};

function fromAudit(a: AuditEntry): ActivityItem {
  const verb: Record<AuditEntry['decision'], string> = {
    allowed: '',
    approved: ' (approved)',
    denied: ' (denied)',
    pending: ' (waiting for you)',
    stopped: ' (stopped)',
  };
  return {
    id: `audit:${a.id}`,
    at: a.at,
    taskId: a.taskId,
    agentId: a.agentId,
    text: `${a.action.charAt(0).toLowerCase()}${a.action.slice(1)}${verb[a.decision]}`,
    tone:
      a.decision === 'denied'
        ? 'bad'
        : a.decision === 'pending'
          ? 'warn'
          : a.decision === 'stopped'
            ? 'neutral'
            : 'ok',
  };
}

/** What agents just did: recent audit history, then live task events as they stream in. */
export function LiveActivity({
  tasks,
  agentName,
}: {
  tasks: readonly Task[];
  agentName: (id: string) => string;
}) {
  const audit = useAuditLog();
  const now = useNow(10_000);
  const [live, setLive] = useState<ActivityItem[]>([]);
  const seeded = [...(audit.data ?? [])]
    .sort((x, y) => y.at.localeCompare(x.at))
    .slice(0, 8)
    .map(fromAudit);

  const taskAgent = new Map(tasks.map((t) => [t.id, t.agentId]));
  useEventStream((e) => {
    if (e.type !== 'task.event') return;
    const item = activityFromEvent(e.event, taskAgent.get(e.event.taskId) ?? null);
    if (item) setLive((l) => pushActivity(l, item));
  });

  const items = [...live, ...seeded].slice(0, 30);

  return (
    <Card className="flex min-h-0 min-w-0 flex-col">
      <CardHeader
        as="h2"
        title={
          <span className="inline-flex items-center gap-1.5">
            <LiveDot />
            Live activity
          </span>
        }
      />
      {audit.isPending ? (
        <Skeleton className="h-20" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Sparkles aria-hidden />}
          title="Quiet for now"
          description="What your agents do shows up here as it happens."
          className="py-6"
        />
      ) : (
        <ol
          aria-label="Live activity"
          aria-live="polite"
          aria-relevant="additions"
          className="flex max-h-[320px] flex-col gap-2 overflow-y-auto"
        >
          {items.map((it) => {
            const who = it.agentId ? agentName(it.agentId) : 'Orqivo';
            return (
              <li
                key={it.id}
                className="flex items-start gap-2 text-[12.5px]"
                data-live={it.id.startsWith('audit:') ? undefined : ''}
              >
                <span
                  aria-hidden
                  className={cn('mt-[6px] size-2 flex-none rounded-full', TONE_DOT[it.tone])}
                />
                <span className="min-w-0 flex-1 break-words">
                  <b className="font-semibold">{who}</b> {it.text}
                  {it.taskId ? (
                    <>
                      {' '}
                      <Link
                        to="/tasks/$taskId"
                        params={{ taskId: it.taskId }}
                        className="text-ink-2 underline-offset-2 hover:underline"
                      >
                        {it.taskId}
                      </Link>
                    </>
                  ) : null}
                </span>
                <span className="flex-none text-xs text-ink-2">{timeAgo(it.at, now)}</span>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}

export function useHomeData() {
  const tasks = useTasks();
  const agents = useAgents();
  const { workspaceId } = useWorkspaceScope();
  const all = tasks.data ?? [];
  const scoped = workspaceId ? all.filter((t) => t.workspaceId === workspaceId) : all;
  const agentList = agents.data ?? [];
  const agentName = (id: string) => agentList.find((a) => a.id === id)?.name ?? id;
  return { tasks: scoped, loading: tasks.isPending, agents: agentList, agentName };
}
