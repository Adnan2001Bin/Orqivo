// Pure helpers for Home and Tasks: grouping, KPIs, filters, timeline, failure fixes, CSV.
// Kept free of React so they're unit-tested directly (task-logic.test.ts).
import type { Agent, Approval, Task, TaskEvent, TaskStatus, Workspace } from '@orqivo/shared';
import type { TaskStatus as ChipStatus } from '@orqivo/ui';

/* ---------------- status ---------------- */

/** How a backend status shows in the UI (StatusChip status + label). */
export const STATUS_VIEW: Record<TaskStatus, { chip: ChipStatus; label: string }> = {
  queued: { chip: 'queued', label: 'Queued' },
  running: { chip: 'running', label: 'Running' },
  needs_approval: { chip: 'needs_approval', label: 'Needs approval' },
  needs_input: { chip: 'needs_approval', label: 'Needs your answer' },
  completed: { chip: 'completed', label: 'Completed' },
  failed: { chip: 'failed', label: 'Failed' },
  cancelled: { chip: 'idle', label: 'Cancelled' },
};

/* ---------------- groups (Linear-style list) ---------------- */

export type GroupId = 'running' | 'needs_you' | 'queued' | 'failed' | 'done' | 'cancelled';

export const GROUPS: { id: GroupId; label: string; statuses: TaskStatus[] }[] = [
  { id: 'running', label: 'Running', statuses: ['running'] },
  { id: 'needs_you', label: 'Needs you', statuses: ['needs_approval', 'needs_input'] },
  { id: 'queued', label: 'Queued', statuses: ['queued'] },
  { id: 'failed', label: 'Failed', statuses: ['failed'] },
  { id: 'done', label: 'Done', statuses: ['completed'] },
  { id: 'cancelled', label: 'Cancelled', statuses: ['cancelled'] },
];

export const groupOf = (s: TaskStatus): GroupId => GROUPS.find((g) => g.statuses.includes(s))!.id;

/** Newest activity first: started (or created) time, then id. */
export function byRecent(a: Task, b: Task): number {
  const ta = a.endedAt ?? a.startedAt ?? a.createdAt;
  const tb = b.endedAt ?? b.startedAt ?? b.createdAt;
  return tb.localeCompare(ta) || b.id.localeCompare(a.id, undefined, { numeric: true });
}

/** Tasks bucketed by group, in GROUPS order; empty groups are dropped. */
export function groupTasks(tasks: readonly Task[]) {
  return GROUPS.map((g) => ({
    ...g,
    tasks: tasks.filter((t) => g.statuses.includes(t.status)).sort(byRecent),
  })).filter((g) => g.tasks.length > 0);
}

const GROUP_IDS = new Set<string>(GROUPS.map((g) => g.id));

/** `running,needs_you` (URL search) → known group ids. */
export function parseGroups(status: string | undefined): GroupId[] {
  return (status ?? '').split(',').filter((g): g is GroupId => GROUP_IDS.has(g));
}

/* ---------------- filters ---------------- */

export interface TaskListFilter {
  /** Groups to show; empty/undefined = all. */
  groups?: GroupId[];
  agentId?: string;
  workspaceId?: string | null;
  trigger?: Task['trigger'];
  q?: string;
}

export function filterTasks(tasks: readonly Task[], f: TaskListFilter): Task[] {
  const q = f.q?.trim().toLowerCase();
  return tasks.filter(
    (t) =>
      (!f.groups?.length || f.groups.includes(groupOf(t.status))) &&
      (!f.agentId || t.agentId === f.agentId) &&
      (!f.workspaceId || t.workspaceId === f.workspaceId) &&
      (!f.trigger || t.trigger === f.trigger) &&
      (!q || t.title.toLowerCase().includes(q) || t.id.toLowerCase().includes(q)),
  );
}

/* ---------------- Home ---------------- */

const startOfDay = (now: number) => {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

const endedToday = (t: Task, now: number) =>
  !!t.endedAt && Date.parse(t.endedAt) >= startOfDay(now);

export interface HomeKpis {
  running: Task[];
  /** Tasks waiting on the user (approval or answer). */
  needsYou: Task[];
  completedToday: number;
  completedYesterday: number;
  failed: Task[];
  /** Oldest pending approval, for “oldest 12m”. */
  oldestPending: Approval | null;
}

export function homeKpis(
  tasks: readonly Task[],
  pendingApprovals: readonly Approval[],
  now: number,
): HomeKpis {
  const today = startOfDay(now);
  const yesterday = today - 24 * 3600_000;
  return {
    running: tasks.filter((t) => t.status === 'running'),
    needsYou: tasks.filter((t) => t.status === 'needs_approval' || t.status === 'needs_input'),
    completedToday: tasks.filter((t) => t.status === 'completed' && endedToday(t, now)).length,
    completedYesterday: tasks.filter((t) => {
      if (t.status !== 'completed' || !t.endedAt) return false;
      const e = Date.parse(t.endedAt);
      return e >= yesterday && e < today;
    }).length,
    failed: tasks.filter((t) => t.status === 'failed' && endedToday(t, now)),
    oldestPending:
      [...pendingApprovals].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0] ?? null,
  };
}

export function greeting(now: number): string {
  const h = new Date(now).getHours();
  if (h < 5) return 'Working late';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** “2 agents running · 3 need you · Sunday 30 Nov”. */
export function statusLine(running: number, needsYou: number, now: number): string {
  const date = new Date(now).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
  const wait =
    needsYou === 0 ? 'nothing needs you' : `${needsYou} need${needsYou === 1 ? 's' : ''} you`;
  return `${plural(running, 'agent')} running · ${wait} · ${date}`;
}

export function names(list: readonly string[], max = 2): string {
  if (list.length <= max) return list.join(', ');
  return `${list.slice(0, max).join(', ')} +${list.length - max}`;
}

/** Active tasks for the Home control table: running first, then waiting, then queued. */
export function activeRows(tasks: readonly Task[]): Task[] {
  const order: Partial<Record<TaskStatus, number>> = {
    running: 0,
    needs_approval: 1,
    needs_input: 1,
    queued: 2,
  };
  return tasks
    .filter((t) => order[t.status] !== undefined)
    .sort((a, b) => order[a.status]! - order[b.status]! || byRecent(a, b));
}

/* ---------------- open questions ---------------- */

export interface OpenQuestion {
  questionId: string;
  text: string;
  options: string[];
  at: string;
}

/** The task's latest question that hasn't been answered yet. */
export function openQuestion(events: readonly TaskEvent[]): OpenQuestion | null {
  const answered = new Set(
    events.filter((e) => e.type === 'question.answer').map((e) => e.questionId),
  );
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]!;
    if (e.type === 'question' && !answered.has(e.questionId))
      return { questionId: e.questionId, text: e.text, options: e.options, at: e.at };
  }
  return null;
}

/* ---------------- live activity ---------------- */

export type ActivityTone = 'ok' | 'bad' | 'warn' | 'info' | 'neutral';

export interface ActivityItem {
  id: string;
  at: string;
  taskId: string | null;
  agentId: string | null;
  /** “edited 2 files in /src”, without the agent name. */
  text: string;
  tone: ActivityTone;
}

/** A live task event as a feed line, or null for noise (text deltas, usage, user messages). */
export function activityFromEvent(e: TaskEvent, agentId: string | null): ActivityItem | null {
  const base = { id: `${e.taskId}:${e.seq}`, at: e.at, taskId: e.taskId, agentId };
  switch (e.type) {
    case 'tool.use':
      return { ...base, text: lowerFirst(e.summary), tone: 'neutral' };
    case 'tool.result':
      return e.ok ? null : { ...base, text: `was blocked: ${lowerFirst(e.summary)}`, tone: 'bad' };
    case 'file.changed':
      return {
        ...base,
        text: `${e.change === 'deleted' ? 'deleted' : e.change === 'added' ? 'created' : 'edited'} ${e.path} (+${e.additions} −${e.deletions})`,
        tone: 'ok',
      };
    case 'permission.request':
      return { ...base, text: 'asked for your approval', tone: 'warn' };
    case 'question':
      return { ...base, text: `asked: ${e.text}`, tone: 'warn' };
    case 'error':
      return { ...base, text: `failed: ${e.message}`, tone: 'bad' };
    case 'status':
      if (e.status === 'running') return { ...base, text: 'started', tone: 'info' };
      if (e.status === 'completed') return { ...base, text: 'finished', tone: 'ok' };
      if (e.status === 'cancelled') return { ...base, text: 'was stopped', tone: 'neutral' };
      return null;
    default:
      return null;
  }
}

function lowerFirst(s: string): string {
  return s ? s[0]!.toLowerCase() + s.slice(1) : s;
}

/** Newest first, de-duplicated, capped. */
export function pushActivity(list: readonly ActivityItem[], item: ActivityItem, max = 30) {
  if (list.some((x) => x.id === item.id)) return list as ActivityItem[];
  return [item, ...list].slice(0, max);
}

/* ---------------- task detail timeline ---------------- */

export interface TimelineEntry {
  seq: number;
  at: string;
  text: string;
  tone: 'ok' | 'bad' | 'warn' | 'neutral';
}

/** The task's events as a readable step log (stream text collapsed, noise left out). */
export function timeline(events: readonly TaskEvent[]): TimelineEntry[] {
  const out: TimelineEntry[] = [];
  const toolNames = new Map<string, string>();
  for (const e of events) {
    const at = e.at;
    const seq = e.seq;
    switch (e.type) {
      case 'status':
        if (e.status === 'running' && !out.some((x) => x.text === 'Session started'))
          out.push({ seq, at, text: 'Session started', tone: 'ok' });
        else if (e.status === 'completed') out.push({ seq, at, text: 'Completed', tone: 'ok' });
        else if (e.status === 'cancelled')
          out.push({ seq, at, text: 'Cancelled', tone: 'neutral' });
        break;
      case 'tool.use':
        toolNames.set(e.toolUseId, e.summary);
        out.push({ seq, at, text: e.summary, tone: 'neutral' });
        break;
      case 'tool.result':
        if (!e.ok)
          out.push({
            seq,
            at,
            text: `${e.summary}: ${toolNames.get(e.toolUseId) ?? 'tool call'}`,
            tone: 'bad',
          });
        break;
      case 'file.changed':
        out.push({ seq, at, text: `${cap(e.change)} ${e.path}`, tone: 'ok' });
        break;
      case 'permission.request':
        out.push({ seq, at, text: 'Asked for approval', tone: 'warn' });
        break;
      case 'question':
        out.push({ seq, at, text: `Asked: ${e.text}`, tone: 'warn' });
        break;
      case 'question.answer':
        out.push({ seq, at, text: `You answered: ${e.answer}`, tone: 'neutral' });
        break;
      case 'error':
        out.push({ seq, at, text: e.message, tone: 'bad' });
        break;
      case 'result':
        out.push({ seq, at, text: 'Report ready', tone: 'ok' });
        break;
      default:
        break;
    }
  }
  return out;
}

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/* ---------------- failure → fix actions ---------------- */

export type FailureFix =
  | {
      kind: 'grant_write';
      workspaceId: string;
      /** Workspace folder to open up, e.g. `Downloads`. */
      folder: string;
      /** Already writable (the user granted it since the failure). */
      granted: boolean;
    }
  | { kind: 'edit_agent'; agentId: string };

export interface Failure {
  reason: string;
  code: string | null;
  fixes: FailureFix[];
}

/** Why a failed task failed, and what would fix it (policy denials → grant access). */
export function explainFailure(
  task: Task,
  events: readonly TaskEvent[],
  workspace: Workspace | undefined,
): Failure | null {
  if (task.status !== 'failed') return null;
  const err = [...events].reverse().find((e) => e.type === 'error');
  const code = err?.type === 'error' ? err.code : null;
  const reason = task.error ?? (err?.type === 'error' ? err.message : 'The task failed.');
  const fixes: FailureFix[] = [];
  if (code === 'policy_denied' && workspace) {
    // the tool call that was blocked tells us which folder it needed
    const blocked = [...events].reverse().find((e) => e.type === 'tool.result' && !e.ok) as
      Extract<TaskEvent, { type: 'tool.result' }> | undefined;
    const use = blocked
      ? (events.find((e) => e.type === 'tool.use' && e.toolUseId === blocked.toolUseId) as
          Extract<TaskEvent, { type: 'tool.use' }> | undefined)
      : undefined;
    const path = typeof use?.input.path === 'string' ? use.input.path : null;
    const folder = path ? folderFor(workspace, path) : null;
    if (folder)
      fixes.push({
        kind: 'grant_write',
        workspaceId: workspace.id,
        folder: folder.path,
        granted: folder.access === 'write',
      });
  }
  if (code === 'policy_denied') fixes.push({ kind: 'edit_agent', agentId: task.agentId });
  return { reason, code, fixes };
}

/** The workspace folder that contains a path (longest match wins). */
function folderFor(ws: Workspace, path: string) {
  const p = path.replace(/\\/g, '/').replace(/^\.\//, '');
  return (
    [...ws.folders]
      .filter((f) => f.path !== '.' && (p === f.path || p.startsWith(`${f.path}/`)))
      .sort((a, b) => b.path.length - a.path.length)[0] ?? null
  );
}

/* ---------------- artifacts ---------------- */

export function commandsRun(events: readonly TaskEvent[]): string[] {
  return events
    .filter((e) => e.type === 'tool.use' && e.tool === 'Bash')
    .map((e) => (e as Extract<TaskEvent, { type: 'tool.use' }>).summary);
}

/* ---------------- durations ---------------- */

export function duration(task: Task, now: number): string | null {
  if (!task.startedAt) return null;
  const end = task.endedAt ? Date.parse(task.endedAt) : now;
  const s = Math.max(0, Math.round((end - Date.parse(task.startedAt)) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
}

/* ---------------- CSV export ---------------- */

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  // also guard against spreadsheet formula injection
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function tasksCsv(
  tasks: readonly Task[],
  agents: readonly Agent[],
  workspaces: readonly Workspace[],
): string {
  const agentName = new Map(agents.map((a) => [a.id, a.name]));
  const wsName = new Map(workspaces.map((w) => [w.id, w.name]));
  const header = [
    'id',
    'title',
    'status',
    'priority',
    'agent',
    'workspace',
    'trigger',
    'created',
    'started',
    'ended',
    'cost_usd_estimate',
    'error',
  ];
  const rows = tasks.map((t) => [
    t.id,
    t.title,
    t.status,
    t.priority,
    agentName.get(t.agentId) ?? t.agentId,
    wsName.get(t.workspaceId) ?? t.workspaceId,
    t.triggerLabel ? `${t.trigger}: ${t.triggerLabel}` : t.trigger,
    t.createdAt,
    t.startedAt,
    t.endedAt,
    t.usage?.costUsdEstimate ?? '',
    t.error,
  ]);
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

/** Save text as a file (browser download; Electron shows its save flow). */
export function downloadText(filename: string, text: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
