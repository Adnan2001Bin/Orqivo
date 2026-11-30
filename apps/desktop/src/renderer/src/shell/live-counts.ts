import type { Notification, Task, TaskStatus } from '@orqivo/shared';
import { useApprovals, useNotifications, useTasks } from '@/client';

export const ACTIVE_STATUSES: readonly TaskStatus[] = [
  'queued',
  'running',
  'needs_approval',
  'needs_input',
];
export const isActive = (t: Task) => ACTIVE_STATUSES.includes(t.status);

/**
 * Inbox badge = pending approvals + unread notifications that aren't approvals
 * (an approval already counts once through the approvals list).
 */
export function inboxCount(pendingApprovals: number, notifications: readonly Notification[]) {
  return pendingApprovals + notifications.filter((n) => !n.read && n.kind !== 'approval').length;
}

export interface ShellCounts {
  running: number;
  /** Waiting on the user: approvals or questions. */
  waiting: number;
  inbox: number;
  /** Most recently started running task, for the status bar. */
  activeTask: Task | null;
}

export function summarize(
  tasks: readonly Task[],
  pendingApprovals: number,
  notifications: readonly Notification[],
): ShellCounts {
  const running = tasks.filter((t) => t.status === 'running');
  const activeTask =
    [...running].sort((a, b) => (b.startedAt ?? '').localeCompare(a.startedAt ?? ''))[0] ?? null;
  return {
    running: running.length,
    waiting: tasks.filter((t) => t.status === 'needs_approval' || t.status === 'needs_input')
      .length,
    inbox: inboxCount(pendingApprovals, notifications),
    activeTask,
  };
}

export function useShellCounts(): ShellCounts {
  const tasks = useTasks();
  const approvals = useApprovals({ status: 'pending' });
  const notifications = useNotifications();
  return summarize(tasks.data ?? [], approvals.data?.length ?? 0, notifications.data ?? []);
}
