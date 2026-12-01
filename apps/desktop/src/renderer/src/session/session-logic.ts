// Pure logic behind the agent session: the normalized event stream (§6) turned into a structured
// chat transcript, the current plan, usage totals, the rich session list and the terminal view.
import {
  TERMINAL_TASK_STATUSES,
  type FileChange,
  type Task,
  type TaskEvent,
  type TaskStatus,
  type Usage,
} from '@orqivo/shared';

/* ---------------- transcript ---------------- */

export type TranscriptItem =
  | { kind: 'user'; key: string; text: string }
  | { kind: 'text'; key: string; text: string }
  | {
      kind: 'tool';
      key: string;
      toolUseId: string;
      tool: string;
      summary: string;
      input: Record<string, unknown>;
      result: { ok: boolean; summary: string; output: string } | null;
    }
  | {
      kind: 'question';
      key: string;
      questionId: string;
      text: string;
      options: string[];
      answer: string | null;
    }
  | { kind: 'approval'; key: string; approvalId: string }
  | {
      kind: 'files';
      key: string;
      files: Pick<FileChange, 'path' | 'change' | 'additions' | 'deletions'>[];
    }
  | { kind: 'result'; key: string; summary: string }
  | { kind: 'error'; key: string; message: string }
  | { kind: 'stopped'; key: string; status: 'cancelled' | 'failed' };

/**
 * Events → chat items. Streamed text chunks merge into one message; a tool result joins its call;
 * an answer joins its question; file changes in a row become one “changed files” line.
 */
export function buildTranscript(events: readonly TaskEvent[]): TranscriptItem[] {
  const out: TranscriptItem[] = [];
  const tools = new Map<string, Extract<TranscriptItem, { kind: 'tool' }>>();
  const questions = new Map<string, Extract<TranscriptItem, { kind: 'question' }>>();
  for (const e of events) {
    const key = `e${e.seq}`;
    const prev = out.at(-1);
    switch (e.type) {
      case 'message.user':
        out.push({ kind: 'user', key, text: e.text });
        break;
      case 'message.delta':
        if (prev?.kind === 'text') prev.text += e.text;
        else out.push({ kind: 'text', key, text: e.text });
        break;
      case 'tool.use': {
        const item = {
          kind: 'tool' as const,
          key,
          toolUseId: e.toolUseId,
          tool: e.tool,
          summary: e.summary,
          input: e.input,
          result: null,
        };
        tools.set(e.toolUseId, item);
        out.push(item);
        break;
      }
      case 'tool.result': {
        const t = tools.get(e.toolUseId);
        if (t) t.result = { ok: e.ok, summary: e.summary, output: e.output };
        break;
      }
      case 'question': {
        const q = {
          kind: 'question' as const,
          key,
          questionId: e.questionId,
          text: e.text,
          options: e.options,
          answer: null,
        };
        questions.set(e.questionId, q);
        out.push(q);
        break;
      }
      case 'question.answer': {
        const q = questions.get(e.questionId);
        if (q) q.answer = e.answer;
        break;
      }
      case 'permission.request':
        out.push({ kind: 'approval', key, approvalId: e.approvalId });
        break;
      case 'file.changed': {
        const f = {
          path: e.path,
          change: e.change,
          additions: e.additions,
          deletions: e.deletions,
        };
        if (prev?.kind === 'files') prev.files.push(f);
        else out.push({ kind: 'files', key, files: [f] });
        break;
      }
      case 'result':
        out.push({ kind: 'result', key, summary: e.summary });
        break;
      case 'error':
        out.push({ kind: 'error', key, message: e.message });
        break;
      case 'status':
        if (e.status === 'cancelled' || e.status === 'failed')
          out.push({ kind: 'stopped', key, status: e.status });
        break;
      default:
        break;
    }
  }
  return out;
}

/** The question still waiting for an answer, if any. */
export function openQuestion(items: readonly TranscriptItem[]) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i]!;
    if (it.kind === 'question') return it.answer === null ? it : null;
  }
  return null;
}

/* ---------------- plan & usage ---------------- */

export type PlanItem = Extract<TaskEvent, { type: 'plan' }>['items'][number];

/** The latest plan the agent published, or null when it has none. */
export function currentPlan(events: readonly TaskEvent[]): PlanItem[] | null {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]!;
    if (e.type === 'plan') return e.items;
  }
  return null;
}

export function totalUsage(events: readonly TaskEvent[]): Usage | null {
  const sum: Usage = { inputTokens: 0, outputTokens: 0, costUsdEstimate: 0 };
  let seen = false;
  for (const e of events) {
    if (e.type !== 'usage') continue;
    seen = true;
    sum.inputTokens += e.usage.inputTokens;
    sum.outputTokens += e.usage.outputTokens;
    sum.costUsdEstimate = Math.round((sum.costUsdEstimate + e.usage.costUsdEstimate) * 100) / 100;
  }
  return seen ? sum : null;
}

export const fmtTokens = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

export function fmtDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

/* ---------------- rich session list ---------------- */

export type SessionGroupId = 'progress' | 'needs' | 'done';

const NEEDS: readonly TaskStatus[] = ['needs_approval', 'needs_input'];
const isTerminal = (t: Task) => TERMINAL_TASK_STATUSES.includes(t.status);

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

/**
 * In progress (running / queued) · Needs you (approval / question) · Done today (finished today).
 * Newest first inside each group; empty groups are left out.
 */
export function sessionGroups(
  tasks: readonly Task[],
  now: number,
): { id: SessionGroupId; label: string; tasks: Task[] }[] {
  const newest = (a: Task, b: Task) =>
    (b.startedAt ?? b.createdAt).localeCompare(a.startedAt ?? a.createdAt) ||
    b.id.localeCompare(a.id, undefined, { numeric: true });
  const groups = [
    {
      id: 'progress' as const,
      label: 'In progress',
      tasks: tasks.filter((t) => t.status === 'running' || t.status === 'queued'),
    },
    {
      id: 'needs' as const,
      label: 'Needs you',
      tasks: tasks.filter((t) => NEEDS.includes(t.status)),
    },
    {
      id: 'done' as const,
      label: 'Done today',
      tasks: tasks.filter(
        (t) => isTerminal(t) && t.endedAt !== null && sameDay(Date.parse(t.endedAt), now),
      ),
    },
  ];
  return groups
    .map((g) => ({ ...g, tasks: [...g.tasks].sort(newest) }))
    .filter((g) => g.tasks.length);
}

/** The one-line status under a session card's title. */
export function statusLine(t: Task): string {
  switch (t.status) {
    case 'needs_approval':
      return `Waiting: ${t.step ?? 'your approval'}`;
    case 'needs_input':
      return 'Waiting for your answer';
    case 'queued':
      return 'Queued';
    case 'completed':
      return t.changedFiles.length
        ? `Done · ${t.changedFiles.length} file${t.changedFiles.length === 1 ? '' : 's'} changed`
        : 'Done';
    case 'failed':
      return t.error ? `Failed: ${t.error}` : 'Failed';
    case 'cancelled':
      return 'Cancelled';
    default:
      return t.step ?? 'Working…';
  }
}

/* ---------------- composer ---------------- */

/** Follow-up ideas above the composer (mock; the real ones come from the agent in v1.x). */
export function suggestions(t: Task): string[] {
  if (t.status === 'completed')
    return t.changedFiles.length
      ? ['Write tests for these changes', 'Explain the changes', 'Open a pull request']
      : ['Fix the top issue', 'Go deeper on point 2', 'Save this as a report'];
  if (t.status === 'failed') return ['Try again with more access', 'Explain what went wrong'];
  if (t.status === 'cancelled') return ['Continue where you stopped'];
  return [];
}

/* ---------------- terminal view (mock of the Claude Code TUI) ---------------- */

export function terminalLines(
  events: readonly TaskEvent[],
  ctx: { cwd: string; agent: string },
): string[] {
  const lines = [
    '╭─ Claude Code ─────────────────────────────────────────',
    `│ cwd: ${ctx.cwd}   agent: ${ctx.agent}   approvals: Orqivo`,
    '╰───────────────────────────────────────────────────────',
  ];
  for (const it of buildTranscript(events)) {
    switch (it.kind) {
      case 'user':
        lines.push('', `> ${it.text}`);
        break;
      case 'text':
        lines.push('', `⏺ ${it.text}`);
        break;
      case 'tool':
        lines.push(`⏺ ${it.tool}(${it.summary})`);
        if (it.result) lines.push(`  ⎿ ${it.result.ok ? '' : '✗ '}${it.result.summary}`);
        else lines.push('  ⎿ running…');
        break;
      case 'question':
        lines.push(
          `? ${it.text}`,
          it.answer ? `  ⎿ ${it.answer}` : '  ⎿ waiting for your answer in Orqivo…',
        );
        break;
      case 'approval':
        lines.push('  ⎿ waiting for approval in Orqivo…');
        break;
      case 'files':
        for (const f of it.files) lines.push(`⏺ Edit(${f.path})  +${f.additions} −${f.deletions}`);
        break;
      case 'result':
        lines.push('', '✓ Done');
        break;
      case 'error':
        lines.push(`✗ ${it.message}`);
        break;
      case 'stopped':
        lines.push(`✗ ${it.status === 'cancelled' ? 'Interrupted by user' : 'Failed'}`);
        break;
    }
  }
  return lines;
}
