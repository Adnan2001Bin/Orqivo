import type { Notification, RuntimeStatus, Settings, Task, Workspace } from '@orqivo/shared';
import { describe, expect, it } from 'vitest';
import { shortcutFor } from './AppShell';
import { inboxCount, summarize } from './live-counts';
import { timeAgo } from './NotificationCenter';
import { resolveCrumbs } from './route-meta';
import { runtimeLabel } from './RuntimePill';
import { railState } from './sidebar-state';
import { planStopAll } from './stop-all';

const task = (id: string, status: Task['status'], extra: Partial<Task> = {}): Task => ({
  id,
  title: id,
  prompt: '',
  agentId: 'dev-assistant',
  workspaceId: 'ecommerce',
  trigger: 'manual',
  triggerLabel: null,
  workflowRunId: null,
  status,
  priority: 2,
  createdAt: '2026-11-30T10:00:00.000Z',
  startedAt: null,
  endedAt: null,
  sessionId: null,
  usage: null,
  result: null,
  error: null,
  changedFiles: [],
  step: null,
  ...extra,
});

const ws = (id: string, uncommitted: number | null): Workspace => ({
  id,
  name: id.toUpperCase(),
  rootPath: `C:\\${id}`,
  instructions: '',
  folders: [],
  agentIds: [],
  fileCount: 0,
  git: uncommitted === null ? null : { branch: 'main', uncommitted },
  updatedAt: '2026-11-30T10:00:00.000Z',
});

const note = (id: string, kind: Notification['kind'], read: boolean): Notification => ({
  id,
  at: '2026-11-30T10:00:00.000Z',
  kind,
  title: id,
  body: '',
  read,
  href: null,
});

describe('shell counts', () => {
  it('counts running and waiting tasks and picks the latest running one as active', () => {
    const tasks = [
      task('T-1', 'running', { startedAt: '2026-11-30T09:00:00.000Z' }),
      task('T-2', 'running', { startedAt: '2026-11-30T09:30:00.000Z' }),
      task('T-3', 'needs_approval'),
      task('T-4', 'needs_input'),
      task('T-5', 'completed'),
    ];
    const s = summarize(tasks, 0, []);
    expect(s.running).toBe(2);
    expect(s.waiting).toBe(2);
    expect(s.activeTask?.id).toBe('T-2');
  });

  it('inbox badge = pending approvals + unread non-approval notifications', () => {
    const notes = [
      note('n1', 'approval', false), // already counted as a pending approval
      note('n2', 'question', false),
      note('n3', 'task_failed', false),
      note('n4', 'task_completed', true),
    ];
    expect(inboxCount(3, notes)).toBe(5);
    expect(inboxCount(0, [])).toBe(0);
  });
});

describe('planStopAll', () => {
  it('asks first when an active task’s workspace has uncommitted changes', () => {
    const p = planStopAll(
      [task('T-1', 'running'), task('T-2', 'completed', { workspaceId: 'saas' })],
      [ws('ecommerce', 2), ws('saas', 5)],
    );
    expect(p.active.map((t) => t.id)).toEqual(['T-1']);
    expect(p.needsConfirm).toBe(true);
    expect(p.uncommitted).toEqual([
      expect.objectContaining({ workspaceId: 'ecommerce', files: 2 }),
    ]);
  });

  it('counts a task’s own changed files', () => {
    const p = planStopAll(
      [
        task('T-1', 'needs_approval', {
          workspaceId: 'saas',
          changedFiles: [{ path: 'a.ts', kind: 'modified', added: 1, removed: 0 } as never],
        }),
      ],
      [ws('saas', 0)],
    );
    expect(p.needsConfirm).toBe(true);
    expect(p.uncommitted[0]?.files).toBe(1);
  });

  it('stops straight away when nothing is uncommitted, and does nothing when idle', () => {
    expect(planStopAll([task('T-1', 'running')], [ws('ecommerce', 0)]).needsConfirm).toBe(false);
    expect(planStopAll([task('T-1', 'running')], [ws('ecommerce', null)]).needsConfirm).toBe(false);
    expect(planStopAll([task('T-1', 'failed')], [ws('ecommerce', 3)]).active).toEqual([]);
  });
});

describe('shortcuts', () => {
  const key = (k: Partial<KeyboardEvent>) =>
    shortcutFor({
      key: '',
      code: '',
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      altKey: false,
      ...k,
    });
  it('Ctrl/⌘ K opens the palette', () => {
    expect(key({ key: 'k', ctrlKey: true })).toBe('palette');
    expect(key({ key: 'K', metaKey: true })).toBe('palette');
    expect(key({ key: 'k' })).toBeNull();
  });
  it('Ctrl+Shift+. stops all, whatever the layout reports as key', () => {
    expect(key({ key: '>', code: 'Period', ctrlKey: true, shiftKey: true })).toBe('stop-all');
    expect(key({ key: '.', code: 'Period', metaKey: true, shiftKey: true })).toBe('stop-all');
    expect(key({ key: '.', code: 'Period', ctrlKey: true })).toBeNull();
  });
  it('Ctrl/⌘ B toggles the sidebar', () => {
    expect(key({ key: 'b', ctrlKey: true })).toBe('toggle-sidebar');
    expect(key({ key: 'B', metaKey: true })).toBe('toggle-sidebar');
  });
  it('Ctrl+N starts a new task; Alt combos are ignored', () => {
    expect(key({ key: 'n', ctrlKey: true })).toBe('new-task');
    expect(key({ key: 'k', ctrlKey: true, altKey: true })).toBeNull();
  });
});

describe('runtime pill label', () => {
  const rt = (state: RuntimeStatus['state']): RuntimeStatus => ({
    state,
    version: '2.1.4',
    path: null,
    lastTestMs: null,
    checkedAt: '2026-11-30T10:00:00.000Z',
    message: null,
  });
  const conn = (mode: Settings['connection']['mode']): Settings['connection'] => ({
    mode,
    apiKeyHint: null,
    provider: mode === 'cloud_provider' ? 'bedrock' : null,
  });
  it('names the connection and its health', () => {
    expect(runtimeLabel(rt('healthy'), conn('api_key'))).toEqual({
      label: 'Claude · API key · healthy',
      tone: 'ok',
    });
    expect(runtimeLabel(rt('healthy'), conn('cloud_provider')).label).toBe(
      'Claude · Bedrock · healthy',
    );
    expect(runtimeLabel(rt('not_found'), conn('api_key')).tone).toBe('bad');
    expect(runtimeLabel(rt('not_signed_in'), conn('claude_code_signin')).tone).toBe('warn');
    expect(runtimeLabel(undefined, undefined).tone).toBe('muted');
  });
});

describe('helpers', () => {
  it('timeAgo', () => {
    const now = Date.parse('2026-11-30T12:00:00.000Z');
    expect(timeAgo('2026-11-30T11:59:30.000Z', now)).toBe('just now');
    expect(timeAgo('2026-11-30T11:55:00.000Z', now)).toBe('5m ago');
    expect(timeAgo('2026-11-30T09:00:00.000Z', now)).toBe('3h ago');
    expect(timeAgo('2026-11-28T12:00:00.000Z', now)).toBe('2d ago');
  });
  it('resolveCrumbs supports static and param crumbs', () => {
    expect(resolveCrumbs({ crumbs: [{ label: 'Home' }] }, {})).toEqual([{ label: 'Home' }]);
    expect(
      resolveCrumbs(
        { crumbs: (p) => [{ label: 'Tasks', to: '/tasks' }, { label: p.taskId! }] },
        {
          taskId: 'T-1',
        },
      ),
    ).toEqual([{ label: 'Tasks', to: '/tasks' }, { label: 'T-1' }]);
    expect(resolveCrumbs(undefined, {})).toEqual([]);
  });
});

describe('sidebar collapse', () => {
  it('normal pages follow the saved choice; editor pages are the rail unless expanded there', () => {
    expect(railState(false, false, false)).toBe(false);
    expect(railState(false, true, false)).toBe(true);
    expect(railState(true, false, false)).toBe(true);
    expect(railState(true, false, true)).toBe(false);
    expect(railState(true, true, true)).toBe(false);
  });
});
