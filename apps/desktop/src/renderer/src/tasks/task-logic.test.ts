import type { Agent, Approval, Task, TaskEvent, Workspace } from '@orqivo/shared';
import { describe, expect, it } from 'vitest';
import {
  activeRows,
  activityFromEvent,
  duration,
  explainFailure,
  filterTasks,
  greeting,
  groupTasks,
  homeKpis,
  openQuestion,
  parseGroups,
  pushActivity,
  statusLine,
  tasksCsv,
  timeline,
} from './task-logic';

const NOW = new Date(2026, 10, 30, 19, 0, 0).getTime(); // local 19:00, Monday 30 Nov 2026
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const MIN = 60_000;

function task(p: Partial<Task> & Pick<Task, 'id' | 'status'>): Task {
  return {
    title: `Task ${p.id}`,
    prompt: 'do it',
    agentId: 'dev',
    workspaceId: 'ws',
    trigger: 'manual',
    triggerLabel: null,
    workflowRunId: null,
    priority: 2,
    createdAt: ago(10 * MIN),
    startedAt: ago(10 * MIN),
    endedAt: null,
    sessionId: null,
    usage: null,
    result: null,
    error: null,
    changedFiles: [],
    step: null,
    ...p,
  };
}

let seq = 0;
const ev = (e: Record<string, unknown>): TaskEvent =>
  ({ taskId: 'T-1', seq: ++seq, at: ago(MIN), ...e }) as TaskEvent;

const ws: Workspace = {
  id: 'personal',
  name: 'Personal',
  rootPath: 'C:\\me',
  instructions: '',
  folders: [
    { path: 'Invoices', access: 'write' },
    { path: 'Downloads', access: 'read' },
  ],
  agentIds: [],
  fileCount: 1,
  git: null,
  updatedAt: ago(0),
};

describe('grouping & filters', () => {
  const list = [
    task({ id: 'T-1', status: 'completed', endedAt: ago(5 * MIN) }),
    task({ id: 'T-2', status: 'running' }),
    task({ id: 'T-3', status: 'needs_input' }),
    task({ id: 'T-4', status: 'needs_approval', agentId: 'rev', trigger: 'workflow' }),
    task({ id: 'T-5', status: 'failed', endedAt: ago(MIN), workspaceId: 'personal' }),
    task({ id: 'T-6', status: 'cancelled', endedAt: ago(MIN) }),
  ];

  it('groups by status in Linear order and drops empty groups', () => {
    const g = groupTasks(list);
    expect(g.map((x) => x.id)).toEqual(['running', 'needs_you', 'failed', 'done', 'cancelled']);
    expect(g[1]!.tasks.map((t) => t.id).sort()).toEqual(['T-3', 'T-4']);
  });

  it('parses URL groups and ignores junk', () => {
    expect(parseGroups('running,needs_you,bogus')).toEqual(['running', 'needs_you']);
    expect(parseGroups(undefined)).toEqual([]);
  });

  it('filters by group, agent, workspace, trigger and text', () => {
    expect(filterTasks(list, { groups: ['needs_you'] }).map((t) => t.id)).toEqual(['T-3', 'T-4']);
    expect(filterTasks(list, { agentId: 'rev' }).map((t) => t.id)).toEqual(['T-4']);
    expect(filterTasks(list, { workspaceId: 'personal' }).map((t) => t.id)).toEqual(['T-5']);
    expect(filterTasks(list, { trigger: 'workflow' }).map((t) => t.id)).toEqual(['T-4']);
    expect(filterTasks(list, { q: 't-6' }).map((t) => t.id)).toEqual(['T-6']);
    expect(filterTasks(list, {})).toHaveLength(6);
  });

  it('active rows: running, then waiting, then queued', () => {
    const rows = activeRows([...list, task({ id: 'T-7', status: 'queued' })]);
    // same start time inside a rank → newest id first
    expect(rows.map((t) => t.id)).toEqual(['T-2', 'T-4', 'T-3', 'T-7']);
  });
});

describe('Home numbers', () => {
  it('counts running, needs you, completed today vs yesterday, failed today', () => {
    const k = homeKpis(
      [
        task({ id: 'T-1', status: 'running' }),
        task({ id: 'T-2', status: 'needs_approval' }),
        task({ id: 'T-3', status: 'completed', endedAt: ago(MIN) }),
        task({ id: 'T-4', status: 'completed', endedAt: ago(2 * MIN) }),
        task({ id: 'T-5', status: 'completed', endedAt: ago(24 * 60 * MIN) }),
        task({ id: 'T-6', status: 'failed', endedAt: ago(MIN) }),
        task({ id: 'T-7', status: 'failed', endedAt: ago(3 * 24 * 60 * MIN) }),
      ],
      [
        { id: 'A-1', createdAt: ago(2 * MIN) } as Approval,
        { id: 'A-2', createdAt: ago(12 * MIN) } as Approval,
      ],
      NOW,
    );
    expect(k.running).toHaveLength(1);
    expect(k.needsYou).toHaveLength(1);
    expect(k.completedToday).toBe(2);
    expect(k.completedYesterday).toBe(1);
    expect(k.failed.map((t) => t.id)).toEqual(['T-6']);
    expect(k.oldestPending?.id).toBe('A-2');
  });

  it('greets by time of day and writes the live status line', () => {
    expect(greeting(NOW)).toBe('Good evening');
    expect(greeting(new Date(2026, 10, 30, 9).getTime())).toBe('Good morning');
    expect(statusLine(2, 3, NOW)).toBe('2 agents running · 3 need you · Monday 30 Nov');
    expect(statusLine(1, 0, NOW)).toMatch(/^1 agent running · nothing needs you/);
    expect(statusLine(0, 1, NOW)).toMatch(/1 needs you/);
  });
});

describe('live activity', () => {
  it('turns useful events into feed lines and skips noise', () => {
    expect(activityFromEvent(ev({ type: 'message.delta', text: 'hi' }), 'dev')).toBeNull();
    expect(activityFromEvent(ev({ type: 'usage', usage: {} }), 'dev')).toBeNull();
    const edit = activityFromEvent(
      ev({
        type: 'file.changed',
        path: 'src/a.ts',
        change: 'modified',
        additions: 3,
        deletions: 1,
      }),
      'dev',
    )!;
    expect(edit.text).toBe('edited src/a.ts (+3 −1)');
    expect(edit.tone).toBe('ok');
    const blocked = activityFromEvent(
      ev({
        type: 'tool.result',
        toolUseId: 'x',
        ok: false,
        summary: 'Blocked by policy',
        output: '',
      }),
      'dev',
    )!;
    expect(blocked.text).toBe('was blocked: blocked by policy');
    expect(activityFromEvent(ev({ type: 'status', status: 'running' }), null)!.text).toBe(
      'started',
    );
  });

  it('pushes newest first, de-duplicates and caps', () => {
    const a = activityFromEvent(ev({ type: 'status', status: 'running' }), null)!;
    const b = activityFromEvent(ev({ type: 'status', status: 'completed' }), null)!;
    let list = pushActivity([], a);
    list = pushActivity(list, b);
    list = pushActivity(list, a);
    expect(list.map((x) => x.text)).toEqual(['finished', 'started']);
    expect(pushActivity(list, { ...a, id: 'new' }, 2)).toHaveLength(2);
  });
});

describe('task detail', () => {
  const failedEvents = [
    ev({ type: 'status', status: 'running' }),
    ev({
      type: 'tool.use',
      toolUseId: 'tu-9',
      tool: 'Write',
      summary: 'Move 31 files into Downloads/2026-11',
      input: { path: 'Downloads/2026-11' },
    }),
    ev({
      type: 'tool.result',
      toolUseId: 'tu-9',
      ok: false,
      summary: 'Blocked by policy',
      output: '',
    }),
    ev({
      type: 'error',
      message: 'Permission denied: Downloads is read-only',
      code: 'policy_denied',
    }),
    ev({ type: 'status', status: 'failed' }),
  ];
  const failed = task({
    id: 'T-138',
    status: 'failed',
    agentId: 'file-organizer',
    workspaceId: 'personal',
    error: 'Permission denied: Downloads is read-only',
  });

  it('builds a readable timeline with the failure highlighted', () => {
    const t = timeline(failedEvents);
    expect(t.map((x) => x.text)).toEqual([
      'Session started',
      'Move 31 files into Downloads/2026-11',
      'Blocked by policy: Move 31 files into Downloads/2026-11',
      'Permission denied: Downloads is read-only',
    ]);
    expect(t.filter((x) => x.tone === 'bad')).toHaveLength(2);
  });

  it('a policy denial offers “grant write” on the blocked folder, then shows it granted', () => {
    const f = explainFailure(failed, failedEvents, ws)!;
    expect(f.reason).toMatch(/read-only/);
    expect(f.fixes).toEqual([
      { kind: 'grant_write', workspaceId: 'personal', folder: 'Downloads', granted: false },
      { kind: 'edit_agent', agentId: 'file-organizer' },
    ]);
    const opened = {
      ...ws,
      folders: ws.folders.map((x) =>
        x.path === 'Downloads' ? { ...x, access: 'write' as const } : x,
      ),
    };
    expect(explainFailure(failed, failedEvents, opened)!.fixes[0]).toMatchObject({ granted: true });
  });

  it('other failures have a reason but no fixes; non-failed tasks have no failure', () => {
    const f = explainFailure(
      { ...failed, error: null },
      [ev({ type: 'error', message: 'Claude API error', code: 'api_error' })],
      ws,
    )!;
    expect(f).toEqual({ reason: 'Claude API error', code: 'api_error', fixes: [] });
    expect(explainFailure({ ...failed, status: 'completed' }, failedEvents, ws)).toBeNull();
  });

  it('finds the open question', () => {
    const q = ev({ type: 'question', questionId: 'q1', text: 'Which?', options: ['A', 'B'] });
    expect(openQuestion([q])?.questionId).toBe('q1');
    expect(
      openQuestion([q, ev({ type: 'question.answer', questionId: 'q1', answer: 'A' })]),
    ).toBeNull();
  });

  it('formats durations', () => {
    expect(duration(task({ id: 'x', status: 'queued', startedAt: null }), NOW)).toBeNull();
    expect(duration(task({ id: 'x', status: 'running', startedAt: ago(42_000) }), NOW)).toBe('42s');
    expect(
      duration(
        task({ id: 'x', status: 'completed', startedAt: ago(5 * MIN), endedAt: ago(MIN - 5000) }),
        NOW,
      ),
    ).toBe('4m 05s');
  });
});

describe('CSV export', () => {
  it('writes a header, names instead of ids, and escapes quotes, commas and formulas', () => {
    const csv = tasksCsv(
      [
        task({ id: 'T-1', status: 'completed', title: 'Say "hi", then leave' }),
        task({
          id: 'T-2',
          status: 'failed',
          title: '=HYPERLINK("x")',
          trigger: 'schedule',
          triggerLabel: 'Daily 18:00',
        }),
      ],
      [{ id: 'dev', name: 'Dev Assistant' } as Agent],
      [{ id: 'ws', name: 'E-commerce' } as Workspace],
    );
    const lines = csv.trimEnd().split('\r\n');
    expect(lines[0]).toBe(
      'id,title,status,priority,agent,workspace,trigger,created,started,ended,cost_usd_estimate,error',
    );
    expect(lines[1]).toContain(
      '"Say ""hi"", then leave",completed,2,Dev Assistant,E-commerce,manual',
    );
    expect(lines[2]).toContain(`"'=HYPERLINK(""x"")"`);
    expect(lines[2]).toContain('schedule: Daily 18:00');
    expect(lines).toHaveLength(3);
  });
});
