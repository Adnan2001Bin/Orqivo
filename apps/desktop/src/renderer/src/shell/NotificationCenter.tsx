import type { Notification } from '@orqivo/shared';
import {
  Button,
  cn,
  IconButton,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from '@orqivo/ui';
import { Link, useNavigate } from '@tanstack/react-router';
import { Bell } from 'lucide-react';
import { useState } from 'react';
import { useMarkNotificationsRead, useNotifications } from '@/client';

/** “5m ago” style relative time. */
export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

const kindTone: Record<Notification['kind'], string> = {
  task_completed: 'bg-ok',
  task_failed: 'bg-bad',
  approval: 'bg-warn',
  question: 'bg-info',
  integration: 'bg-warn',
  schedule: 'bg-teal',
  memory: 'bg-pink',
};

export function NotificationCenter() {
  const { data = [] } = useNotifications();
  const markRead = useMarkNotificationsRead();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const sorted = [...data].sort((a, b) => b.at.localeCompare(a.at));
  const unread = sorted.filter((n) => !n.read);

  const openItem = (n: Notification) => {
    if (!n.read) markRead.mutate([n.id]);
    setOpen(false);
    // hrefs come from the backend; navigate by path string
    if (n.href) void navigate({ to: n.href });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span className="relative inline-flex">
          <IconButton
            label={unread.length ? `Notifications, ${unread.length} unread` : 'Notifications'}
            variant="ghost"
            icon={<Bell />}
          />
          {unread.length ? (
            <span
              aria-hidden
              className="pointer-events-none absolute right-1 top-1 size-2 rounded-full bg-accent ring-2 ring-chrome"
            />
          ) : null}
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" aria-label="Notifications">
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <h2 className="font-display text-sm caps">Notifications</h2>
          <Button
            variant="ghost"
            size="sm"
            disabled={unread.length === 0}
            onClick={() => markRead.mutate(unread.map((n) => n.id))}
          >
            Mark all read
          </Button>
        </div>
        {sorted.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-ink-2">You’re all caught up.</p>
        ) : (
          <ul className="max-h-[min(60vh,420px)] overflow-y-auto p-1.5">
            {sorted.slice(0, 30).map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => openItem(n)}
                  className={cn(
                    'flex w-full cursor-pointer items-start gap-2.5 rounded-in px-2.5 py-2 text-left outline-none hover:bg-surface-2 focus-visible:bg-surface-2',
                    n.read && 'opacity-70',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn('mt-1.5 size-2 flex-none rounded-full', kindTone[n.kind])}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span
                        className={cn('truncate text-[13px] text-ink', !n.read && 'font-semibold')}
                      >
                        {n.title}
                      </span>
                      <span className="flex-none font-mono text-[10.5px] text-ink-2">
                        {timeAgo(n.at)}
                      </span>
                    </span>
                    <span className="line-clamp-2 text-xs text-ink-2">{n.body}</span>
                  </span>
                  {n.read ? null : <span className="sr-only">Unread</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-line p-1.5">
          <PopoverClose asChild>
            <Link
              to="/inbox"
              className="block rounded-in px-2.5 py-2 text-center text-[13px] font-medium text-accent-ink outline-none hover:bg-surface-2 focus-visible:bg-surface-2"
            >
              Open Inbox
            </Link>
          </PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  );
}
