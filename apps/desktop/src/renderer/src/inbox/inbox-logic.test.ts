// @vitest-environment jsdom
import type { Approval, Notification, Task } from '@orqivo/shared';
import { describe, expect, it } from 'vitest';
import {
  buildInbox,
  filterCounts,
  filterInbox,
  fmtCountdown,
  inboxKeyFor,
  nextItemId,
  parseFilter,
  taskIdFromHref,
  validateInboxSearch,
} from './inbox-logic';

const approval = (id: string, at: string, status: Approval['status'] = 'pending'): Approval => ({
  id,
  taskId: 'T-1',
  workflowRunId: null,
  agentId: 'dev',
  workspaceId: 'ws',
  kind: 'edit',
  title: `Approval ${id}`,
  reason: 'why',
  policyReason: 'policy',
  risk: 'medium',
  status,
  createdAt: at,
  expiresAt: '2026-12-02T00:00:00.000Z',
  decidedAt: null,
  decidedBy: null,
  note: null,
  files: [],
  command: null,
});

const note = (
  id: string,
  kind: Notification['kind'],
  at: string,
  href: string | null,
  read = false,
): Notification => ({ id, kind, at, href, read, title: id, body: '' });

const task = (id: string, status: Task['status']) =>
  ({ id, status, agentId: 'a', workspaceId: 'w' }) as Task;

describe('buildInbox', () => {
  const approvals = [
    approval('A-1', '2026-12-01T09:00:00.000Z'),
    approval('A-0', '2026-12-01T11:00:00.000Z', 'approved'),
  ];
  const notifications = [
    note('N-1', 'approval', '2026-12-01T09:00:00.000Z', '/inbox/A-1'),
    note('N-2', 'task_failed', '2026-12-01T10:00:00.000Z', '/tasks/T-9'),
    note('N-3', 'task_completed', '2026-12-01T08:00:00.000Z', '/tasks/T-8', true),
    note('N-4', 'question', '2026-12-01T07:00:00.000Z', '/tasks/T-5'),
    note('N-5', 'question', '2026-12-01T06:00:00.000Z', '/tasks/T-5'),
    note('N-6', 'memory', '2026-12-01T12:00:00.000Z', '/memory'),
  ];
  const tasks = [task('T-5', 'needs_input'), task('T-9', 'failed')];
  const items = buildInbox(approvals, notifications, tasks);

  it('skips approval notifications (the approval is the item) and maps kinds', () => {
    expect(items.map((i) => i.id)).not.toContain('N-1');
    expect(Object.fromEntries(items.map((i) => [i.id, i.kind]))).toEqual({
      'A-1': 'approval',
      'A-0': 'approval',
      'N-2': 'failure',
      'N-3': 'report',
      'N-4': 'question',
      'N-5': 'question',
      'N-6': 'other',
    });
  });

  it('lists what needs you first, then newest first', () => {
    expect(items.map((i) => i.id)).toEqual(['A-1', 'N-4', 'N-6', 'A-0', 'N-2', 'N-3', 'N-5']);
  });

  it('only the newest question of a waiting task is open', () => {
    expect(items.find((i) => i.id === 'N-4')?.open).toBe(true);
    expect(items.find((i) => i.id === 'N-5')?.open).toBe(false);
  });

  it('filters and counts what still needs a look', () => {
    expect(filterInbox(items, 'failures').map((i) => i.id)).toEqual(['N-2']);
    expect(filterCounts(items)).toEqual({
      all: 5, // A-1, N-4, N-6, N-2, N-5 (unread)
      approvals: 1,
      questions: 2,
      failures: 1,
      reports: 0,
    });
  });

  it('picks the next open item after a decision', () => {
    expect(nextItemId(items, 'A-1')).toBe('N-4');
    expect(nextItemId(items, 'N-4')).toBe('A-1');
    expect(nextItemId([items[0]!], 'A-1')).toBeNull();
  });
});

describe('helpers', () => {
  it('reads task ids from hrefs', () => {
    expect(taskIdFromHref('/tasks/T-142')).toBe('T-142');
    expect(taskIdFromHref('/workflows/x')).toBeNull();
    expect(taskIdFromHref(null)).toBeNull();
  });

  it('parses the filter search param', () => {
    expect(parseFilter('questions')).toBe('questions');
    expect(parseFilter('nope')).toBe('all');
    expect(validateInboxSearch({ filter: 'all' })).toEqual({});
    expect(validateInboxSearch({ filter: 'reports' })).toEqual({ filter: 'reports' });
  });

  it.each([
    [0, '0s'],
    [12_000, '12s'],
    [250_000, '4m 10s'],
    [(23 * 60 + 58) * 60_000, '23h 58m'],
    [50 * 3_600_000, '2d 2h'],
    [-5, '0s'],
  ])('countdown %d ms → %s', (ms, text) => {
    expect(fmtCountdown(ms)).toBe(text);
  });

  it('maps triage keys, but not while typing or with modifiers', () => {
    const body = document.createElement('div');
    const input = document.createElement('textarea');
    const k = (key: string, target: EventTarget = body, mod = false) =>
      inboxKeyFor({ key, target, ctrlKey: mod, metaKey: false, altKey: false });
    expect(['a', 'D', 's', 'r', 'j', 'ArrowUp'].map((x) => k(x))).toEqual([
      'approve',
      'deny',
      'always',
      'open',
      'next',
      'prev',
    ]);
    expect(k('a', input)).toBeNull();
    expect(k('a', body, true)).toBeNull();
    expect(k('x')).toBeNull();
  });
});
