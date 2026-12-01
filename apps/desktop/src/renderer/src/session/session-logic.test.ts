// C08: events → transcript, plan, usage, the session list groups and the terminal view.
import type { Task, TaskEvent } from '@orqivo/shared';
import { describe, expect, it } from 'vitest';
import {
  buildTranscript,
  currentPlan,
  openQuestion,
  sessionGroups,
  statusLine,
  suggestions,
  terminalLines,
  totalUsage,
} from './session-logic';

let seq = 0;
const ev = (e: Record<string, unknown>): TaskEvent =>
  ({ taskId: 'T-1', seq: ++seq, at: '2026-11-30T10:00:00.000Z', ...e }) as TaskEvent;

const run: TaskEvent[] = [
  ev({ type: 'message.user', text: 'Analyze it' }),
  ev({ type: 'status', status: 'running' }),
  ev({ type: 'message.delta', text: 'I’ll start ' }),
  ev({ type: 'message.delta', text: 'by reading.' }),
  ev({
    type: 'tool.use',
    toolUseId: 'tu1',
    tool: 'Read',
    summary: 'Read a.ts',
    input: { path: 'a.ts' },
  }),
  ev({
    type: 'plan',
    items: [
      { text: 'Read', status: 'in_progress' },
      { text: 'Fix', status: 'pending' },
    ],
  }),
  ev({ type: 'tool.result', toolUseId: 'tu1', ok: true, summary: '10 lines', output: 'x' }),
  ev({ type: 'usage', usage: { inputTokens: 1000, outputTokens: 100, costUsdEstimate: 0.01 } }),
  ev({ type: 'question', questionId: 'q1', text: 'Which first?', options: ['A', 'B'] }),
  ev({ type: 'permission.request', approvalId: 'A-9' }),
  ev({ type: 'file.changed', path: 'a.ts', change: 'modified', additions: 2, deletions: 1 }),
  ev({ type: 'file.changed', path: 'b.ts', change: 'added', additions: 5, deletions: 0 }),
  ev({ type: 'usage', usage: { inputTokens: 500, outputTokens: 50, costUsdEstimate: 0.02 } }),
  ev({
    type: 'plan',
    items: [
      { text: 'Read', status: 'done' },
      { text: 'Fix', status: 'in_progress' },
    ],
  }),
];

describe('buildTranscript', () => {
  const items = buildTranscript(run);

  it('merges streamed text and pairs tool calls with their results', () => {
    expect(items.map((i) => i.kind)).toEqual([
      'user',
      'text',
      'tool',
      'question',
      'approval',
      'files',
    ]);
    expect(items[1]).toMatchObject({ kind: 'text', text: 'I’ll start by reading.' });
    expect(items[2]).toMatchObject({
      kind: 'tool',
      tool: 'Read',
      result: { ok: true, summary: '10 lines' },
    });
  });

  it('groups consecutive file changes into one line', () => {
    expect(items.at(-1)).toMatchObject({
      kind: 'files',
      files: [{ path: 'a.ts' }, { path: 'b.ts' }],
    });
  });

  it('an open question stays open until its answer arrives', () => {
    expect(openQuestion(items)).toMatchObject({ questionId: 'q1', answer: null });
    const answered = buildTranscript([
      ...run,
      ev({ type: 'question.answer', questionId: 'q1', answer: 'A' }),
    ]);
    expect(openQuestion(answered)).toBeNull();
    expect(answered.find((i) => i.kind === 'question')).toMatchObject({ answer: 'A' });
  });

  it('a tool without a result is still running', () => {
    const t = buildTranscript([
      ev({ type: 'tool.use', toolUseId: 'x', tool: 'Bash', summary: 'npm test', input: {} }),
    ]);
    expect(t[0]).toMatchObject({ kind: 'tool', result: null });
  });

  it('shows stops and errors, but not routine status changes', () => {
    const t = buildTranscript([
      ev({ type: 'status', status: 'running' }),
      ev({ type: 'error', message: 'Boom', code: 'x' }),
      ev({ type: 'status', status: 'cancelled' }),
      ev({ type: 'result', summary: '# Report' }),
    ]);
    expect(t.map((i) => i.kind)).toEqual(['error', 'stopped', 'result']);
  });
});

describe('plan and usage', () => {
  it('the latest plan wins', () => {
    expect(currentPlan(run)).toEqual([
      { text: 'Read', status: 'done' },
      { text: 'Fix', status: 'in_progress' },
    ]);
    expect(currentPlan(run.slice(0, 3))).toBeNull();
  });

  it('usage adds up across events', () => {
    expect(totalUsage(run)).toEqual({
      inputTokens: 1500,
      outputTokens: 150,
      costUsdEstimate: 0.03,
    });
    expect(totalUsage([])).toBeNull();
  });
});

const NOW = Date.parse('2026-11-30T12:00:00.000Z');
const task = (p: Partial<Task> & Pick<Task, 'id' | 'status'>): Task => ({
  title: p.id,
  prompt: '',
  agentId: 'a',
  workspaceId: 'w',
  trigger: 'manual',
  triggerLabel: null,
  workflowRunId: null,
  priority: 2,
  createdAt: '2026-11-30T09:00:00.000Z',
  startedAt: '2026-11-30T09:00:00.000Z',
  endedAt: null,
  sessionId: null,
  usage: null,
  result: null,
  error: null,
  changedFiles: [],
  step: null,
  ...p,
});

describe('session list', () => {
  it('groups In progress · Needs you · Done today, newest first, skipping old and empty groups', () => {
    const groups = sessionGroups(
      [
        task({ id: 'T-1', status: 'running', startedAt: '2026-11-30T09:00:00.000Z' }),
        task({ id: 'T-2', status: 'queued', startedAt: '2026-11-30T11:00:00.000Z' }),
        task({ id: 'T-3', status: 'needs_input' }),
        task({ id: 'T-4', status: 'completed', endedAt: '2026-11-30T10:00:00.000Z' }),
        task({ id: 'T-5', status: 'failed', endedAt: '2026-11-28T10:00:00.000Z' }),
      ],
      NOW,
    );
    expect(groups.map((g) => [g.id, g.tasks.map((t) => t.id)])).toEqual([
      ['progress', ['T-2', 'T-1']],
      ['needs', ['T-3']],
      ['done', ['T-4']],
    ]);
    expect(sessionGroups([], NOW)).toEqual([]);
  });

  it('status lines say what is going on', () => {
    expect(statusLine(task({ id: 'x', status: 'needs_input' }))).toBe('Waiting for your answer');
    expect(statusLine(task({ id: 'x', status: 'running', step: 'Reading · 2/7' }))).toBe(
      'Reading · 2/7',
    );
    expect(
      statusLine(
        task({
          id: 'x',
          status: 'completed',
          changedFiles: [{ path: 'a', change: 'added', additions: 1, deletions: 0 }],
        }),
      ),
    ).toBe('Done · 1 file changed');
  });

  it('suggests follow-ups only for finished sessions', () => {
    expect(suggestions(task({ id: 'x', status: 'running' }))).toEqual([]);
    expect(suggestions(task({ id: 'x', status: 'completed' })).length).toBeGreaterThan(0);
  });
});

describe('terminal view', () => {
  it('renders the stream like the Claude Code TUI', () => {
    const lines = terminalLines(run, { cwd: 'C:\\shop', agent: 'Dev' });
    expect(lines[1]).toContain('cwd: C:\\shop');
    expect(lines).toContain('> Analyze it');
    expect(lines).toContain('⏺ Read(Read a.ts)');
    expect(lines).toContain('  ⎿ 10 lines');
    expect(lines).toContain('  ⎿ waiting for approval in Orqivo…');
    expect(lines).toContain('⏺ Edit(b.ts)  +5 −0');
  });
});
