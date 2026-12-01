// Unified Inbox (wf-approvals, ui_inbox = inbox, ui_approvals = split): one list for approvals,
// agent questions, failures and finished reports. Pure helpers so the page stays thin.
import type { Approval, Notification, Task } from '@orqivo/shared';

export type InboxKind = 'approval' | 'question' | 'failure' | 'report' | 'other';
export type InboxFilter = 'all' | 'approvals' | 'questions' | 'failures' | 'reports';

export const FILTERS: ReadonlyArray<{ id: InboxFilter; label: string; kinds: InboxKind[] }> = [
  { id: 'all', label: 'All', kinds: ['approval', 'question', 'failure', 'report', 'other'] },
  { id: 'approvals', label: 'Approvals', kinds: ['approval'] },
  { id: 'questions', label: 'Questions', kinds: ['question'] },
  { id: 'failures', label: 'Failures', kinds: ['failure'] },
  { id: 'reports', label: 'Reports', kinds: ['report'] },
];

export const parseFilter = (v: unknown): InboxFilter =>
  FILTERS.some((f) => f.id === v) ? (v as InboxFilter) : 'all';

/** `?filter=` on the Inbox routes (`all` is the default and stays out of the URL). */
export interface InboxSearch {
  filter?: InboxFilter;
}
export function validateInboxSearch(s: Record<string, unknown>): InboxSearch {
  const filter = parseFilter(s.filter);
  return filter === 'all' ? {} : { filter };
}

export interface InboxItem {
  /** Approval id (`A-…`) or notification id (`N-…`): the `/inbox/$itemId` param. */
  id: string;
  kind: InboxKind;
  title: string;
  body: string;
  at: string;
  /** Waiting on the user: a pending approval or a question still open. Listed first. */
  open: boolean;
  /** Bold in the list and counted in the filter tabs. */
  unread: boolean;
  agentId: string | null;
  workspaceId: string | null;
  taskId: string | null;
  href: string | null;
  approval: Approval | null;
  notification: Notification | null;
}

const NOTIFICATION_KIND: Record<Notification['kind'], InboxKind | null> = {
  approval: null, // shown through the approval itself
  question: 'question',
  task_failed: 'failure',
  task_completed: 'report',
  integration: 'other',
  schedule: 'other',
  memory: 'other',
};

/** `T-142` from `/tasks/T-142`, else null. */
export function taskIdFromHref(href: string | null): string | null {
  const m = href?.match(/^\/tasks\/([^/?#]+)$/);
  return m ? decodeURIComponent(m[1]!) : null;
}

/** The notification that announced an approval (so opening the approval marks it read). */
export function approvalNotification(
  approvalId: string,
  notifications: readonly Notification[],
): Notification | undefined {
  return notifications.find((n) => n.kind === 'approval' && n.href === `/inbox/${approvalId}`);
}

export function buildInbox(
  approvals: readonly Approval[],
  notifications: readonly Notification[],
  tasks: readonly Task[],
): InboxItem[] {
  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const items: InboxItem[] = approvals.map((a) => ({
    id: a.id,
    kind: 'approval',
    title: a.title,
    body: a.reason,
    at: a.createdAt,
    open: a.status === 'pending',
    unread: a.status === 'pending',
    agentId: a.agentId,
    workspaceId: a.workspaceId,
    taskId: a.taskId,
    href: a.taskId ? `/tasks/${a.taskId}` : null,
    approval: a,
    notification: null,
  }));

  // newest question per task: only that one can still be open
  const latestQuestion = new Map<string, string>();
  for (const n of [...notifications].sort((x, y) => x.at.localeCompare(y.at))) {
    const tid = taskIdFromHref(n.href);
    if (n.kind === 'question' && tid) latestQuestion.set(tid, n.id);
  }

  for (const n of notifications) {
    const kind = NOTIFICATION_KIND[n.kind];
    if (!kind) continue;
    const taskId = taskIdFromHref(n.href);
    const task = taskId ? taskById.get(taskId) : undefined;
    const open =
      kind === 'question' &&
      !!taskId &&
      task?.status === 'needs_input' &&
      latestQuestion.get(taskId) === n.id;
    items.push({
      id: n.id,
      kind,
      title: n.title,
      body: n.body,
      at: n.at,
      open,
      unread: open || !n.read,
      agentId: task?.agentId ?? null,
      workspaceId: task?.workspaceId ?? null,
      taskId,
      href: n.href,
      approval: null,
      notification: n,
    });
  }

  return items.sort(
    (a, b) =>
      Number(b.open) - Number(a.open) || b.at.localeCompare(a.at) || a.id.localeCompare(b.id),
  );
}

export function filterInbox(items: readonly InboxItem[], filter: InboxFilter): InboxItem[] {
  const kinds = FILTERS.find((f) => f.id === filter)!.kinds;
  return items.filter((i) => kinds.includes(i.kind));
}

/** Per tab: how many items still need a look (open or unread). */
export function filterCounts(items: readonly InboxItem[]): Record<InboxFilter, number> {
  const out = { all: 0, approvals: 0, questions: 0, failures: 0, reports: 0 };
  for (const f of FILTERS)
    out[f.id] = items.filter((i) => f.kinds.includes(i.kind) && (i.open || i.unread)).length;
  return out;
}

/** The item to select after `currentId` is handled: the next open one, else the next one. */
export function nextItemId(items: readonly InboxItem[], currentId: string): string | null {
  const idx = items.findIndex((i) => i.id === currentId);
  const rest = [...items.slice(idx + 1), ...items.slice(0, Math.max(0, idx))];
  return (rest.find((i) => i.open) ?? items[idx + 1] ?? null)?.id ?? null;
}

/** “23h 58m”, “4m 10s”, “12s” until an approval auto-denies. */
export function fmtCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

export type InboxKey = 'approve' | 'deny' | 'always' | 'open' | 'next' | 'prev';

/** Triage keys: A approve · D deny… · S always allow (save a rule) · R open in session · J/K move. */
export function inboxKeyFor(
  e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'> & { target: EventTarget | null },
): InboxKey | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const t = e.target as HTMLElement | null;
  if (
    t &&
    (t.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) ||
      t.closest?.('[role="dialog"],[role="menu"],[role="listbox"]'))
  )
    return null;
  switch (e.key.toLowerCase()) {
    case 'a':
      return 'approve';
    case 'd':
      return 'deny';
    case 's':
      return 'always';
    case 'r':
      return 'open';
    case 'j':
    case 'arrowdown':
      return 'next';
    case 'k':
    case 'arrowup':
      return 'prev';
    default:
      return null;
  }
}
