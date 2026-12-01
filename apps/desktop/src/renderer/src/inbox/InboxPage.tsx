// Unified Inbox: list + detail (decisions ui_inbox = inbox, ui_approvals = split).
import type { Approval } from '@orqivo/shared';
import { Avatar, Card, Chip, cn, EmptyState, PageHeader, Segmented, Skeleton } from '@orqivo/ui';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  AlertTriangle,
  Bell,
  CircleHelp,
  FileText,
  FolderOutput,
  Inbox,
  Pencil,
  Send,
  Terminal,
  Trash2,
  Workflow,
} from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import {
  useAgents,
  useApprovals,
  useBackendNow,
  useMarkNotificationsRead,
  useNotifications,
  useTasks,
  useWorkspaces,
} from '@/client';
import { timeAgo } from '@/shell/NotificationCenter';
import { ApprovalDetail, NotificationDetail, riskTone, type DetailActions } from './InboxDetail';
import {
  approvalNotification,
  buildInbox,
  filterCounts,
  filterInbox,
  FILTERS,
  inboxKeyFor,
  nextItemId,
  type InboxFilter,
  type InboxItem,
} from './inbox-logic';

const APPROVAL_ICON: Record<Approval['kind'], ReactNode> = {
  edit: <Pencil />,
  command: <Terminal />,
  external: <Send />,
  delete: <Trash2 />,
  outside: <FolderOutput />,
  workflow: <Workflow />,
};
const KIND_ICON = {
  question: <CircleHelp />,
  failure: <AlertTriangle />,
  report: <FileText />,
  other: <Bell />,
} as const;

function itemIcon(i: InboxItem) {
  return i.approval ? APPROVAL_ICON[i.approval.kind] : KIND_ICON[i.kind as keyof typeof KIND_ICON];
}

function itemTag(i: InboxItem) {
  const a = i.approval;
  if (a) {
    if (a.status === 'pending') return <Chip tone={riskTone[a.risk]}>{a.risk}</Chip>;
    return (
      <Chip tone={a.status === 'approved' ? 'ok' : 'bad'}>
        {a.status === 'expired' ? 'expired' : a.status}
      </Chip>
    );
  }
  if (i.kind === 'question') return <Chip tone="accent">Question</Chip>;
  if (i.kind === 'failure') return <Chip tone="bad">Failure</Chip>;
  if (i.kind === 'report') return <Chip>Report</Chip>;
  return null;
}

export function InboxPage({ itemId, filter }: { itemId: string | null; filter: InboxFilter }) {
  const navigate = useNavigate();
  const approvals = useApprovals();
  const notifications = useNotifications();
  const tasks = useTasks();
  const agents = useAgents();
  const workspaces = useWorkspaces();
  const markRead = useMarkNotificationsRead();
  const now = useBackendNow(15_000);
  const actionsRef = useRef<DetailActions | null>(null);

  const all = buildInbox(approvals.data ?? [], notifications.data ?? [], tasks.data ?? []);
  const items = filterInbox(all, filter);
  const counts = filterCounts(all);
  const selected = (itemId ? all.find((i) => i.id === itemId) : items[0]) ?? null;
  const loading = approvals.isPending || notifications.isPending;

  const agentById = new Map((agents.data ?? []).map((a) => [a.id, a.name]));
  const wsById = new Map((workspaces.data ?? []).map((w) => [w.id, w.name]));
  const names = {
    agentName: (id: string | null) => (id ? (agentById.get(id) ?? id) : null),
    workspaceName: (id: string | null) => (id ? (wsById.get(id) ?? id) : null),
  };

  // `all` is the default: keep it out of the URL
  const filterSearch = filter === 'all' ? {} : { filter };
  const go = (id: string | null, replace = false) => {
    if (id)
      void navigate({
        to: '/inbox/$itemId',
        params: { itemId: id },
        search: filterSearch,
        replace,
      });
  };
  const setFilter = (f: InboxFilter) =>
    void navigate({ to: '/inbox', search: f === 'all' ? {} : { filter: f } });

  // opening an item marks its notification read (an approval's own notification too)
  const selectedId = selected?.id ?? null;
  useEffect(() => {
    if (!selected) return;
    const n = selected.notification ?? approvalNotification(selected.id, notifications.data ?? []);
    if (n && !n.read) markRead.mutate([n.id]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per selected item
  }, [selectedId, notifications.data]);

  // keyboard triage
  const state = useRef({ items, selected });
  useEffect(() => {
    state.current = { items, selected };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = inboxKeyFor(e);
      if (!key) return;
      const { items: list, selected: cur } = state.current;
      const idx = cur ? list.findIndex((i) => i.id === cur.id) : -1;
      if (key === 'next' || key === 'prev') {
        const target = list[key === 'next' ? idx + 1 : Math.max(0, idx - 1)] ?? list[0];
        if (target) {
          e.preventDefault();
          go(target.id, true);
        }
        return;
      }
      if (key === 'open') {
        if (cur?.href) {
          e.preventDefault();
          void navigate({ to: cur.href });
        }
        return;
      }
      const actions = actionsRef.current;
      if (!actions) return;
      e.preventDefault();
      if (key === 'approve') actions.approve();
      else if (key === 'deny') actions.deny();
      else actions.always();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reads the latest list via ref
  }, [filter]);

  const needYou = all.filter((i) => i.open).length;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={<Inbox aria-hidden />}
        title="Inbox"
        live={needYou > 0}
        status={`${needYou} need${needYou === 1 ? 's' : ''} you · approvals, questions, failures, reports`}
        actions={
          <Segmented
            aria-label="Show"
            value={filter}
            onValueChange={setFilter}
            options={FILTERS.map((f) => ({
              value: f.id,
              label: (
                <>
                  {f.label}
                  {counts[f.id] ? <span className="ml-1 text-ink-2">{counts[f.id]}</span> : null}
                </>
              ),
            }))}
          />
        }
      />

      <div className="grid min-h-0 gap-3 lg:grid-cols-[340px_minmax(0,1fr)]">
        <nav aria-label="Inbox items" className="min-w-0">
          {loading ? (
            <div className="flex flex-col gap-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Inbox aria-hidden />}
              title="Nothing here"
              description="When an agent needs approval, asks a question, fails or finishes a report, it shows up here."
            />
          ) : (
            <ul className="flex max-h-[calc(100vh-210px)] flex-col gap-1.5 overflow-y-auto pr-1">
              {items.map((i) => {
                const agent = names.agentName(i.agentId);
                const current = i.id === selected?.id;
                return (
                  <li key={i.id}>
                    <Link
                      to="/inbox/$itemId"
                      params={{ itemId: i.id }}
                      search={filterSearch}
                      aria-current={current ? 'page' : undefined}
                      className={cn(
                        'flex flex-col gap-1.5 rounded-in border bg-surface px-3 py-2.5 outline-none hover:border-ink-2/50 focus-visible:ring-2 focus-visible:ring-accent',
                        current ? 'border-accent' : 'border-line',
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          aria-hidden
                          className={cn(
                            'flex-none [&_svg]:size-4',
                            i.open ? 'text-warn-ink' : 'text-ink-2',
                          )}
                        >
                          {itemIcon(i)}
                        </span>
                        <span
                          className={cn(
                            'min-w-0 flex-1 truncate text-[13px]',
                            i.unread ? 'font-semibold text-ink' : 'text-ink-2',
                          )}
                        >
                          {i.title}
                        </span>
                        <span className="flex-none font-mono text-[10.5px] text-ink-2">
                          {timeAgo(i.at, now)}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        {agent ? <Avatar name={agent} size="sm" /> : null}
                        <span className="min-w-0 flex-1 truncate text-xs text-ink-2">
                          {[agent, names.workspaceName(i.workspaceId)]
                            .filter(Boolean)
                            .join(' · ') || i.body}
                        </span>
                        {itemTag(i)}
                      </span>
                      {i.unread ? <span className="sr-only">Needs you</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        <section aria-label="Details" className="min-w-0">
          <Card className="min-h-[320px]">
            {loading ? (
              <Skeleton className="h-40" />
            ) : !selected ? (
              itemId ? (
                <p className="py-10 text-center text-[13px] text-ink-2">
                  {itemId} isn’t in your Inbox anymore.
                </p>
              ) : (
                <p className="py-10 text-center text-[13px] text-ink-2">You’re all caught up.</p>
              )
            ) : selected.approval ? (
              <ApprovalDetail
                key={selected.id}
                approval={selected.approval}
                item={selected}
                names={names}
                actionsRef={actionsRef}
                onDecided={() => {
                  // only move on if the user is still looking at the item they decided
                  if (state.current.selected?.id !== selected.id) return;
                  const next = nextItemId(items, selected.id);
                  if (next && all.find((x) => x.id === next)?.open) go(next, true);
                }}
              />
            ) : (
              <NotificationDetail key={selected.id} item={selected} names={names} />
            )}
          </Card>
          <p className="mt-2 text-xs text-ink-2">
            Keys: <b>A</b> approve · <b>D</b> deny · <b>S</b> always allow · <b>R</b> open session ·{' '}
            <b>J</b>/<b>K</b> move
          </p>
        </section>
      </div>
    </div>
  );
}
