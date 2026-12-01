import type { Agent, AgentStatus, PermissionLevel } from '@orqivo/shared';
import {
  Avatar,
  Button,
  Card,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  Input,
  PageHeader,
  PermissionChip,
  Select,
  Skeleton,
  StatusChip,
  cn,
} from '@orqivo/ui';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import {
  ArrowDown,
  ArrowUp,
  Bot,
  ChevronsUpDown,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Search,
  Store,
  Trash2,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useAgents, useTasks, useTemplates, useWorkspaces } from '@/client';
import {
  DEFAULT_DIR,
  buildRows,
  filterRows,
  parseSortKey,
  sortRows,
  teamsOf,
  type SortDir,
  type SortKey,
} from '@/agents/agent-logic';
import { DeleteAgentDialog } from '@/agents/DeleteAgentDialog';
import { lastOpenedAgent } from '@/agents/selection';
import { useNewTask } from '@/shell/new-task';
import { timeAgo } from '@/shell/NotificationCenter';
import { useWorkspaceScope } from '@/shell/workspace-scope';
import { useNow } from '@/tasks/parts';

export interface AgentsSearch {
  q?: string;
  team?: string;
  status?: AgentStatus;
  perm?: PermissionLevel;
  sort?: SortKey;
  dir?: SortDir;
}

const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
const STATUSES: AgentStatus[] = ['running', 'needs_approval', 'queued', 'failed', 'idle'];
const PERMS: PermissionLevel[] = ['read_only', 'assisted', 'autonomous'];
const STATUS_LABEL: Record<AgentStatus, string> = {
  running: 'Running',
  needs_approval: 'Needs approval',
  queued: 'Queued',
  failed: 'Failed',
  idle: 'Idle',
};
const PERM_LABEL: Record<PermissionLevel, string> = {
  read_only: 'Read-only',
  assisted: 'Assisted',
  autonomous: 'Autonomous',
};

export const Route = createFileRoute('/_app/agents/')({
  staticData: { crumbs: [{ label: 'Agents' }] },
  validateSearch: (s: Record<string, unknown>): AgentsSearch => {
    const status = str(s.status);
    const perm = str(s.perm);
    return {
      q: str(s.q),
      team: str(s.team),
      status: STATUSES.includes(status as AgentStatus) ? (status as AgentStatus) : undefined,
      perm: PERMS.includes(perm as PermissionLevel) ? (perm as PermissionLevel) : undefined,
      sort: parseSortKey(s.sort),
      dir: s.dir === 'asc' || s.dir === 'desc' ? s.dir : undefined,
    };
  },
  component: AgentsPage,
});

const COLUMNS: ReadonlyArray<{ key: SortKey; label: string; className?: string }> = [
  { key: 'name', label: 'Agent', className: 'pl-4' },
  { key: 'team', label: 'Team', className: 'hidden xl:table-cell' },
  { key: 'workspace', label: 'Workspace' },
  { key: 'permission', label: 'Permission' },
  { key: 'status', label: 'Status' },
  { key: 'runs', label: 'Runs', className: 'text-right' },
  { key: 'success', label: 'Success', className: 'text-right' },
  { key: 'lastRun', label: 'Last run', className: 'hidden lg:table-cell' },
];

function AgentsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const setSearch = (patch: Partial<AgentsSearch>) =>
    void navigate({ search: (s) => ({ ...s, ...patch }), replace: true });

  const agents = useAgents();
  const tasks = useTasks();
  const templates = useTemplates();
  const workspaces = useWorkspaces();
  const { workspaceId, setWorkspaceId } = useWorkspaceScope();
  const { openNewTask } = useNewTask();
  const now = useNow();
  const [deleting, setDeleting] = useState<Agent | null>(null);

  const all = buildRows(
    agents.data ?? [],
    tasks.data ?? [],
    templates.data ?? [],
    workspaces.data ?? [],
  );
  const scoped = filterRows(all, { workspaceId });
  const teams = teamsOf(scoped);
  const sort = search.sort ?? 'name';
  const dir = search.dir ?? DEFAULT_DIR[sort];
  const rows = sortRows(
    filterRows(scoped, {
      q: search.q,
      team: search.team,
      status: search.status,
      permission: search.perm,
    }),
    sort,
    dir,
  );
  const running = scoped.filter((r) => r.agent.status === 'running').length;
  const needYou = scoped.filter((r) => r.agent.status === 'needs_approval').length;
  const filtering = !!(search.q || search.team || search.status || search.perm);

  const sortBy = (key: SortKey) =>
    setSearch(
      key === sort
        ? { sort: key, dir: dir === 'asc' ? 'desc' : 'asc' }
        : { sort: key, dir: DEFAULT_DIR[key] },
    );
  const open = (id: string) => {
    lastOpenedAgent.set(id);
    void navigate({ to: '/agents/$agentId', params: { agentId: id } });
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={<Bot aria-hidden />}
        title="Agents"
        live={running > 0}
        status={`${scoped.length} agent${scoped.length === 1 ? '' : 's'} · ${running} running · ${needYou} need${needYou === 1 ? 's' : ''} you`}
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link to="/marketplace">
                <Store aria-hidden />
                Install a team
              </Link>
            </Button>
            <Button variant="primary" asChild>
              <Link to="/agents/new">
                <Plus aria-hidden />
                New agent
              </Link>
            </Button>
          </>
        }
      />

      <div role="toolbar" aria-label="Agent filters" className="flex flex-wrap items-center gap-2">
        <label className="relative flex min-w-[220px] flex-1 items-center">
          <span className="sr-only">Search agents</span>
          <Search
            className="pointer-events-none absolute left-2.5 size-3.5 text-ink-2"
            aria-hidden
          />
          <Input
            value={search.q ?? ''}
            onChange={(e) => setSearch({ q: e.target.value || undefined })}
            placeholder="Filter agents by name, role or tag…"
            className="pl-8"
          />
        </label>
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
          aria-label="Status"
          value={search.status ?? 'all'}
          onValueChange={(v) => setSearch({ status: v === 'all' ? undefined : (v as AgentStatus) })}
          options={[
            { value: 'all', label: 'Status: All' },
            ...STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })),
          ]}
        />
        <Select
          size="sm"
          aria-label="Permission"
          value={search.perm ?? 'all'}
          onValueChange={(v) =>
            setSearch({ perm: v === 'all' ? undefined : (v as PermissionLevel) })
          }
          options={[
            { value: 'all', label: 'Permission: All' },
            ...PERMS.map((p) => ({ value: p, label: PERM_LABEL[p] })),
          ]}
        />
        {filtering ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setSearch({ q: undefined, team: undefined, status: undefined, perm: undefined })
            }
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      <div className="grid min-w-0 gap-3 md:grid-cols-[190px_minmax(0,1fr)]">
        <Card className="flex h-fit flex-col gap-0.5 px-2 py-3">
          <h2 className="px-2 pb-2 font-display text-xs caps">Teams</h2>
          <nav aria-label="Teams" className="flex flex-col gap-0.5">
            {[
              { name: 'All agents', count: scoped.length, value: undefined },
              ...teams.map((t) => ({ ...t, value: t.name })),
            ].map((t) => {
              const on = search.team === t.value;
              return (
                <button
                  key={t.name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSearch({ team: t.value })}
                  className={cn(
                    'flex h-8 cursor-pointer items-center gap-2 rounded-ctl px-2 text-left text-[13px] text-ink-2 hover:bg-surface-2 hover:text-ink',
                    on && 'bg-accent/12 font-semibold text-ink',
                  )}
                >
                  <Users className="size-3.5 flex-none" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                  <span className="text-xs text-ink-2">{t.count}</span>
                </button>
              );
            })}
          </nav>
          <div className="my-2 h-px bg-line" />
          <Link
            to="/marketplace"
            className="flex h-8 items-center gap-2 rounded-ctl px-2 text-[13px] text-ink-2 hover:bg-surface-2 hover:text-ink"
          >
            <Store className="size-3.5" aria-hidden />
            Install a team…
          </Link>
        </Card>

        {agents.isPending ? (
          <Card className="flex flex-col gap-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-9" />
            ))}
          </Card>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<Bot aria-hidden />}
            title={filtering || workspaceId ? 'No agents match' : 'No agents yet'}
            description={
              filtering || workspaceId
                ? 'Try other filters, or switch to All workspaces.'
                : 'Create one from scratch, or install a ready-made team.'
            }
            actions={
              filtering || workspaceId ? (
                <Button variant="primary" asChild>
                  <Link to="/agents/new">
                    <Plus aria-hidden />
                    New agent
                  </Link>
                </Button>
              ) : (
                <>
                  <Button variant="primary" asChild>
                    <Link to="/marketplace">
                      <Store aria-hidden />
                      Browse templates
                    </Link>
                  </Button>
                  <Button asChild>
                    <Link to="/agents/new">
                      <Plus aria-hidden />
                      New agent
                    </Link>
                  </Button>
                </>
              )
            }
          />
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-[720px] text-left text-[13px]" aria-label="Agents">
              <thead>
                <tr className="border-b border-line text-xs text-ink-2">
                  {COLUMNS.map((c) => {
                    const active = c.key === sort;
                    const Icon = !active ? ChevronsUpDown : dir === 'asc' ? ArrowUp : ArrowDown;
                    return (
                      <th
                        key={c.key}
                        scope="col"
                        aria-sort={
                          active ? (dir === 'asc' ? 'ascending' : 'descending') : undefined
                        }
                        className={cn('px-2 py-2 font-medium', c.className)}
                      >
                        <button
                          type="button"
                          onClick={() => sortBy(c.key)}
                          className={cn(
                            'inline-flex cursor-pointer items-center gap-1 whitespace-nowrap hover:text-ink',
                            active && 'text-ink',
                          )}
                        >
                          {c.label}
                          <Icon className="size-3" aria-hidden />
                        </button>
                      </th>
                    );
                  })}
                  <th scope="col" className="px-4 py-2">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ agent: a, team, workspaceNames, lastRunAt }) => (
                  <tr
                    key={a.id}
                    data-agent-id={a.id}
                    data-selected={lastOpenedAgent.get() === a.id || undefined}
                    onClick={(e) => {
                      // the name link and the menu handle their own clicks; menu items live in a
                      // portal, so their clicks bubble here through React but not through the DOM
                      const target = e.target as HTMLElement;
                      if (!e.currentTarget.contains(target) || target.closest('a,button')) return;
                      open(a.id);
                    }}
                    className="cursor-pointer border-b border-line last:border-b-0 hover:bg-surface-2 data-[selected]:bg-accent/8"
                  >
                    <td className="py-2 pl-4 pr-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar name={a.name} size="sm" />
                        <div className="flex min-w-0 flex-col">
                          <Link
                            to="/agents/$agentId"
                            params={{ agentId: a.id }}
                            onClick={() => lastOpenedAgent.set(a.id)}
                            className="truncate font-semibold hover:underline"
                          >
                            {a.name}
                          </Link>
                          <span className="max-w-[220px] truncate text-xs text-ink-2">
                            {a.role}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-2 py-2 text-ink-2 xl:table-cell">
                      <span className="block max-w-[170px] truncate" title={team}>
                        {team}
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <span className="block max-w-[160px] truncate">
                        {workspaceNames.join(', ') || '—'}
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <PermissionChip level={a.permissionLevel} />
                    </td>
                    <td className="px-2 py-2">
                      <StatusChip status={a.status} />
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {a.stats.runs.toLocaleString('en-US')}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {a.stats.runs ? `${Math.round(a.stats.successRate * 100)}%` : '—'}
                    </td>
                    <td className="hidden px-2 py-2 text-ink-2 lg:table-cell">
                      {lastRunAt ? timeAgo(lastRunAt, now) : 'Never'}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" aria-label={`Actions for ${a.name}`}>
                            <MoreHorizontal aria-hidden />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => open(a.id)}>
                            <Pencil aria-hidden />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() =>
                              openNewTask({ agentId: a.id, workspaceId: a.workspaceIds[0] })
                            }
                          >
                            <Play aria-hidden />
                            New task
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onSelect={() => setDeleting(a)}
                            className="text-bad-ink [&_svg]:text-bad-ink"
                          >
                            <Trash2 aria-hidden />
                            Delete…
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>

      <DeleteAgentDialog agent={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}
