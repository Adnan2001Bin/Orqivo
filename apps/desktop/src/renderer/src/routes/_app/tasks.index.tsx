import type { Task } from '@orqivo/shared';
import {
  Avatar,
  Button,
  Card,
  Chip,
  EmptyState,
  FilterChip,
  Input,
  PageHeader,
  Select,
  Skeleton,
  toast,
} from '@orqivo/ui';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Download, ListChecks, Plus, Search } from 'lucide-react';
import { useAgents, useTasks, useWorkspaces } from '@/client';
import { isActive } from '@/shell/live-counts';
import { useNewTask } from '@/shell/new-task';
import { timeAgo } from '@/shell/NotificationCenter';
import { useWorkspaceScope } from '@/shell/workspace-scope';
import { PriorityBars, StatusRing, useNow } from '@/tasks/parts';
import { TaskDetailSheet } from '@/tasks/TaskDetail';
import {
  downloadText,
  filterTasks,
  GROUPS,
  groupTasks,
  parseGroups,
  tasksCsv,
  type GroupId,
} from '@/tasks/task-logic';

export interface TasksSearch {
  /** Comma-separated group ids, e.g. `running,needs_you`. */
  status?: string;
  agent?: string;
  trigger?: Task['trigger'];
  q?: string;
  /** Task open in the detail drawer. */
  task?: string;
}

const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);

export const Route = createFileRoute('/_app/tasks/')({
  staticData: { crumbs: [{ label: 'Tasks' }] },
  validateSearch: (s: Record<string, unknown>): TasksSearch => {
    const trigger = str(s.trigger);
    return {
      status: str(s.status),
      agent: str(s.agent),
      trigger:
        trigger === 'manual' || trigger === 'workflow' || trigger === 'schedule'
          ? trigger
          : undefined,
      q: str(s.q),
      task: str(s.task),
    };
  },
  component: TasksPage,
});

function TasksPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const setSearch = (patch: Partial<TasksSearch>) =>
    void navigate({ search: (s) => ({ ...s, ...patch }), replace: true });

  const tasks = useTasks();
  const agents = useAgents();
  const workspaces = useWorkspaces();
  const { workspaceId, setWorkspaceId } = useWorkspaceScope();
  const { openNewTask } = useNewTask();
  const now = useNow();

  const groups = parseGroups(search.status);
  const all = tasks.data ?? [];
  const scoped = filterTasks(all, { workspaceId });
  const filtered = filterTasks(scoped, {
    groups,
    agentId: search.agent,
    trigger: search.trigger,
    q: search.q,
  });
  const grouped = groupTasks(filtered);
  const counts = new Map(groupTasks(scoped).map((g) => [g.id, g.tasks.length]));
  const activeCount = scoped.filter(isActive).length;
  const agentById = new Map((agents.data ?? []).map((a) => [a.id, a]));
  const wsById = new Map((workspaces.data ?? []).map((w) => [w.id, w]));
  const scopeName = workspaceId ? (wsById.get(workspaceId)?.name ?? workspaceId) : 'All workspaces';

  const toggleGroup = (g: GroupId, on: boolean) => {
    const next = on ? [...groups, g] : groups.filter((x) => x !== g);
    setSearch({ status: next.length ? next.join(',') : undefined });
  };
  const filtering = groups.length > 0 || !!search.agent || !!search.trigger || !!search.q;

  const exportCsv = () => {
    downloadText(
      `orqivo-tasks-${new Date().toISOString().slice(0, 10)}.csv`,
      tasksCsv(filtered, agents.data ?? [], workspaces.data ?? []),
    );
    toast.success(`Exported ${filtered.length} task${filtered.length === 1 ? '' : 's'}`);
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={<ListChecks aria-hidden />}
        title="Tasks"
        live={activeCount > 0}
        status={`${activeCount} active · grouped by status · ${scopeName}`}
        actions={
          <>
            <Button variant="ghost" onClick={exportCsv} disabled={!filtered.length}>
              <Download aria-hidden />
              Export CSV
            </Button>
            <Button variant="primary" onClick={() => openNewTask()}>
              <Plus aria-hidden />
              New task
            </Button>
          </>
        }
      />

      <div role="toolbar" aria-label="Task filters" className="flex flex-wrap items-center gap-2">
        <label className="relative flex min-w-[200px] flex-1 items-center">
          <span className="sr-only">Search tasks</span>
          <Search
            className="pointer-events-none absolute left-2.5 size-3.5 text-ink-2"
            aria-hidden
          />
          <Input
            value={search.q ?? ''}
            onChange={(e) => setSearch({ q: e.target.value || undefined })}
            placeholder="Search by title or ID…"
            className="pl-8"
          />
        </label>
        {GROUPS.map((g) => (
          <FilterChip
            key={g.id}
            selected={groups.includes(g.id)}
            onSelectedChange={(on) => toggleGroup(g.id, on)}
          >
            {g.label} <span className="text-ink-2">{counts.get(g.id) ?? 0}</span>
          </FilterChip>
        ))}
        <Select
          size="sm"
          aria-label="Workspace"
          value={workspaceId ?? 'all'}
          onValueChange={(v) => setWorkspaceId(v === 'all' ? null : v)}
          options={[
            { value: 'all', label: 'Workspace: All' },
            ...(workspaces.data ?? []).map((w) => ({ value: w.id, label: w.name })),
          ]}
        />
        <Select
          size="sm"
          aria-label="Agent"
          value={search.agent ?? 'all'}
          onValueChange={(v) => setSearch({ agent: v === 'all' ? undefined : v })}
          options={[
            { value: 'all', label: 'Agent: All' },
            ...(agents.data ?? []).map((a) => ({ value: a.id, label: a.name })),
          ]}
        />
        <Select
          size="sm"
          aria-label="Trigger"
          value={search.trigger ?? 'all'}
          onValueChange={(v) =>
            setSearch({ trigger: v === 'all' ? undefined : (v as Task['trigger']) })
          }
          options={[
            { value: 'all', label: 'Trigger: All' },
            { value: 'manual', label: 'Manual' },
            { value: 'workflow', label: 'Workflow' },
            { value: 'schedule', label: 'Schedule' },
          ]}
        />
        {filtering ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setSearch({ status: undefined, agent: undefined, trigger: undefined, q: undefined })
            }
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      {tasks.isPending ? (
        <Card className="flex flex-col gap-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-8" />
          ))}
        </Card>
      ) : grouped.length === 0 ? (
        <EmptyState
          icon={<ListChecks aria-hidden />}
          title={filtering || workspaceId ? 'No tasks match' : 'No tasks yet'}
          description={
            filtering || workspaceId
              ? 'Try other filters, or switch to All workspaces.'
              : 'Give an agent something to do. Every run lands here with its full history.'
          }
          actions={
            <Button variant="primary" onClick={() => openNewTask()}>
              <Plus aria-hidden />
              {filtering || workspaceId ? 'New task' : 'Ask an agent'}
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden p-0">
          {grouped.map((g) => (
            <section key={g.id} aria-labelledby={`grp-${g.id}`}>
              <h2
                id={`grp-${g.id}`}
                className="flex items-center gap-2 border-b border-line bg-surface-2 px-4 py-2 text-[12.5px] font-semibold"
              >
                <StatusRing status={g.tasks[0]!.status} decorative />
                {g.label}
                <span className="font-normal text-ink-2">{g.tasks.length}</span>
              </h2>
              <ul>
                {g.tasks.map((t) => {
                  const agent = agentById.get(t.agentId);
                  const ws = wsById.get(t.workspaceId);
                  const when = t.endedAt ?? t.startedAt ?? t.createdAt;
                  return (
                    <li key={t.id} className="border-b border-line last:border-b-0">
                      <button
                        type="button"
                        onClick={() => setSearch({ task: t.id })}
                        aria-current={search.task === t.id ? 'true' : undefined}
                        aria-label={`${t.id} ${t.title}`}
                        className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2 aria-[current=true]:bg-accent/8"
                      >
                        <PriorityBars priority={t.priority} />
                        <span className="w-12 flex-none font-mono text-[11.5px] text-ink-2">
                          {t.id}
                        </span>
                        <StatusRing status={t.status} />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-[13px] font-semibold">{t.title}</span>
                          {t.step && (isActive(t) || t.status === 'failed') ? (
                            <span className="truncate text-xs text-ink-2">{t.step}</span>
                          ) : null}
                        </span>
                        {agent ? <Avatar name={agent.name} size="sm" /> : null}
                        <Chip className="hidden md:inline-flex">{ws?.name ?? t.workspaceId}</Chip>
                        <Chip className="hidden lg:inline-flex">
                          {t.trigger === 'manual'
                            ? 'Manual'
                            : t.trigger === 'schedule'
                              ? 'Schedule'
                              : 'Workflow'}
                        </Chip>
                        <span className="w-16 flex-none text-right text-xs text-ink-2">
                          {t.status === 'queued' && t.step ? '' : timeAgo(when, now)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </Card>
      )}

      <TaskDetailSheet
        taskId={search.task ?? null}
        onOpenTask={(id) => setSearch({ task: id })}
        onClose={() => setSearch({ task: undefined })}
      />
    </div>
  );
}
