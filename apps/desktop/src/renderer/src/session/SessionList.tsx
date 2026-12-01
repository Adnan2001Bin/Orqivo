import { Button, Chip, Input, cn } from '@orqivo/ui';
import { Link } from '@tanstack/react-router';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { useAgents, useTasks } from '@/client';
import { useNewTask } from '@/shell/new-task';
import { timeAgo } from '@/shell/NotificationCenter';
import { useNow } from '@/tasks/parts';
import { sessionGroups, statusLine } from './session-logic';

/** Left pane: rich session cards grouped In progress / Needs you / Done today. */
export function SessionList({ currentId }: { currentId: string }) {
  const tasks = useTasks();
  const agents = useAgents();
  const { openNewTask } = useNewTask();
  const now = useNow();
  const [q, setQ] = useState('');
  const agentName = new Map((agents.data ?? []).map((a) => [a.id, a.name]));
  const needle = q.trim().toLowerCase();
  const visible = (tasks.data ?? []).filter(
    (t) =>
      !needle ||
      `${t.id} ${t.title} ${agentName.get(t.agentId) ?? ''}`.toLowerCase().includes(needle),
  );
  const groups = sessionGroups(visible, now);

  return (
    <nav
      aria-label="Sessions"
      className="flex min-h-0 flex-1 flex-col gap-2 border-r border-line bg-surface px-2.5 py-3"
    >
      <div className="flex items-center gap-2 px-1">
        <h2 className="min-w-0 flex-1 font-display text-xs caps">Sessions</h2>
        <Button variant="primary" size="sm" onClick={() => openNewTask()}>
          <Plus aria-hidden />
          New
        </Button>
      </div>
      <label className="relative flex items-center">
        <span className="sr-only">Search sessions</span>
        <Search className="pointer-events-none absolute left-2.5 size-3.5 text-ink-2" aria-hidden />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search sessions…"
          className="h-7 pl-8 text-xs"
        />
      </label>
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1 pb-2">
        {groups.length === 0 ? (
          <p className="px-1 text-xs text-ink-2">
            {needle ? 'No sessions match.' : 'No sessions today.'}
          </p>
        ) : null}
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`sg-${g.id}`} className="flex flex-col gap-1.5">
            <h3
              id={`sg-${g.id}`}
              className="flex items-center px-1 text-[11px] font-semibold text-ink-2"
            >
              <span className="flex-1">{g.label}</span>
              {g.tasks.length}
            </h3>
            <ul className="flex flex-col gap-1.5">
              {g.tasks.map((t) => {
                const on = t.id === currentId;
                const live = t.status === 'running';
                return (
                  <li key={t.id}>
                    <Link
                      to="/tasks/$taskId"
                      params={{ taskId: t.id }}
                      aria-current={on ? 'page' : undefined}
                      className={cn(
                        'flex flex-col gap-0.5 rounded-in border px-2.5 py-2 hover:bg-surface-2',
                        on ? 'border-accent bg-accent/8' : 'border-line',
                      )}
                    >
                      <span className="flex items-center text-[10.5px] text-ink-2">
                        <span className="min-w-0 flex-1 truncate">
                          {agentName.get(t.agentId) ?? t.agentId}
                        </span>
                        {timeAgo(t.startedAt ?? t.createdAt, now).replace(' ago', '')}
                      </span>
                      <span className="truncate text-[12.5px] font-semibold">{t.title}</span>
                      <span
                        className={cn(
                          'truncate text-[11px]',
                          live ? 'text-accent-ink' : 'text-ink-2',
                          t.status === 'failed' && 'text-bad-ink',
                        )}
                      >
                        {live ? '● ' : ''}
                        {statusLine(t)}
                      </span>
                      <span className="mt-1 flex flex-wrap gap-1">
                        <Chip className="h-[18px] px-1.5 text-[10px]">{t.id}</Chip>
                        {t.status === 'needs_approval' ? (
                          <Chip tone="warn" className="h-[18px] px-1.5 text-[10px]">
                            approval
                          </Chip>
                        ) : t.status === 'needs_input' ? (
                          <Chip tone="warn" className="h-[18px] px-1.5 text-[10px]">
                            question
                          </Chip>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
}
