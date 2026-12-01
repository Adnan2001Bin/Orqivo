// When an agent starts waiting on the user (approval or question): an in-app toast, plus an
// OS notification when the window isn't focused and desktop notifications are on (Settings ›
// Notifications). Watches the notifications list, so workflow approvals are covered too.
import type { Notification, TaskEvent } from '@orqivo/shared';
import { toast } from '@orqivo/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { keys, useNotifications, useSettings } from '@/client';

const ALERT_KINDS: ReadonlySet<Notification['kind']> = new Set(['approval', 'question']);

/** Notifications that arrived since the last check and should alert. */
export function newAlerts(
  seen: ReadonlySet<string>,
  list: readonly Notification[],
): Notification[] {
  return list.filter((n) => !seen.has(n.id) && !n.read && ALERT_KINDS.has(n.kind));
}

function showOsNotification(n: Notification, open: () => void) {
  const N = globalThis.Notification;
  if (!N || N.permission !== 'granted') return;
  try {
    const os = new N(n.title, { body: n.body, tag: n.id });
    os.onclick = () => {
      window.focus();
      open();
    };
  } catch {
    // some environments expose the API but refuse construction; the toast is enough
  }
}

export function AttentionAlerts() {
  const notifications = useNotifications();
  const qc = useQueryClient();
  const settings = useSettings();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    /** Is this approval part of the session on screen? (Its request event is already streamed.) */
    const inOpenSession = (href: string) => {
      const taskId = pathname.match(/^\/tasks\/([^/]+)$/)?.[1];
      if (!taskId || !href.startsWith('/inbox/')) return false;
      const approvalId = href.slice('/inbox/'.length);
      const events = qc.getQueryData<TaskEvent[]>(keys.taskEvents(decodeURIComponent(taskId)));
      return !!events?.some((e) => e.type === 'permission.request' && e.approvalId === approvalId);
    };
    const list = notifications.data;
    if (!list) return;
    // the first load is history, not news
    if (!seen.current) {
      seen.current = new Set(list.map((n) => n.id));
      return;
    }
    const fresh = newAlerts(seen.current, list);
    for (const n of list) seen.current.add(n.id);
    for (const n of fresh) {
      const href = n.href;
      // already looking at it: the Inbox lists it live, the session shows the card inline
      const onInbox = pathname === '/inbox' || pathname.startsWith('/inbox/');
      if (onInbox || (href && (pathname === href || inOpenSession(href)))) continue;
      const open = () => {
        if (href) void navigate({ to: href });
      };
      toast.warning(n.title, {
        id: n.id,
        description: n.body,
        action: href ? { label: 'Review', onClick: open } : undefined,
      });
      if (settings.data?.notifications.desktop && !document.hasFocus()) showOsNotification(n, open);
    }
  }, [notifications.data, settings.data, pathname, navigate, qc]);

  return null;
}
