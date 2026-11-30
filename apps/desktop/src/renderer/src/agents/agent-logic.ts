// Pure logic behind the Agents table and the agent builder: rows, sorting, filters, teams, the
// builder draft and its validation, the folder-access tree. No React here, so it's unit-tested.
import {
  DEFAULT_ASK_BEFORE,
  isProtectedPath,
  type Agent,
  type AgentInput,
  type AgentStatus,
  type FolderAccess,
  type PermissionLevel,
  type Task,
  type Template,
  type Workspace,
} from '@orqivo/shared';

/* ---------------- table rows ---------------- */

export const NO_TEAM = 'No team';

export interface AgentRow {
  agent: Agent;
  /** The team (template) it was installed from, or “No team”. */
  team: string;
  workspaceNames: string[];
  /** When its latest run started or ended; null = never ran. */
  lastRunAt: string | null;
}

export function buildRows(
  agents: readonly Agent[],
  tasks: readonly Task[],
  templates: readonly Template[],
  workspaces: readonly Workspace[],
): AgentRow[] {
  const tpl = new Map(templates.map((t) => [t.id, t.name]));
  const ws = new Map(workspaces.map((w) => [w.id, w.name]));
  const last = new Map<string, string>();
  for (const t of tasks) {
    const when = t.endedAt ?? t.startedAt;
    if (!when) continue;
    const prev = last.get(t.agentId);
    if (!prev || when > prev) last.set(t.agentId, when);
  }
  return agents.map((agent) => ({
    agent,
    team: (agent.templateId && tpl.get(agent.templateId)) || NO_TEAM,
    workspaceNames: agent.workspaceIds.map((id) => ws.get(id) ?? id),
    lastRunAt: last.get(agent.id) ?? null,
  }));
}

/** Teams for the side panel, biggest first, “No team” last. */
export function teamsOf(rows: readonly AgentRow[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.team, (counts.get(r.team) ?? 0) + 1);
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort(
      (a, b) =>
        Number(a.name === NO_TEAM) - Number(b.name === NO_TEAM) ||
        b.count - a.count ||
        a.name.localeCompare(b.name),
    );
}

/* ---------------- filters ---------------- */

export interface AgentFilter {
  q?: string;
  workspaceId?: string | null;
  status?: AgentStatus;
  permission?: PermissionLevel;
  team?: string;
}

export function filterRows(rows: readonly AgentRow[], f: AgentFilter): AgentRow[] {
  const q = f.q?.trim().toLowerCase();
  return rows.filter(({ agent: a, team }) => {
    if (f.workspaceId && !a.workspaceIds.includes(f.workspaceId)) return false;
    if (f.status && a.status !== f.status) return false;
    if (f.permission && a.permissionLevel !== f.permission) return false;
    if (f.team && team !== f.team) return false;
    if (q) {
      const hay = [a.name, a.role, ...a.tags].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/* ---------------- sorting ---------------- */

export const SORT_KEYS = [
  'name',
  'team',
  'workspace',
  'permission',
  'status',
  'runs',
  'success',
  'lastRun',
] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortDir = 'asc' | 'desc';

const PERMISSION_ORDER: Record<PermissionLevel, number> = {
  read_only: 0,
  assisted: 1,
  autonomous: 2,
};
/** Most urgent first when sorting ascending. */
const STATUS_ORDER: Record<AgentStatus, number> = {
  needs_approval: 0,
  failed: 1,
  running: 2,
  queued: 3,
  idle: 4,
};

/** Numbers and dates read best biggest/newest first; text A→Z. */
export const DEFAULT_DIR: Record<SortKey, SortDir> = {
  name: 'asc',
  team: 'asc',
  workspace: 'asc',
  permission: 'asc',
  status: 'asc',
  runs: 'desc',
  success: 'desc',
  lastRun: 'desc',
};

function compare(a: AgentRow, b: AgentRow, key: SortKey): number {
  switch (key) {
    case 'name':
      return a.agent.name.localeCompare(b.agent.name);
    case 'team':
      return a.team.localeCompare(b.team);
    case 'workspace':
      return (a.workspaceNames[0] ?? '').localeCompare(b.workspaceNames[0] ?? '');
    case 'permission':
      return PERMISSION_ORDER[a.agent.permissionLevel] - PERMISSION_ORDER[b.agent.permissionLevel];
    case 'status':
      return STATUS_ORDER[a.agent.status] - STATUS_ORDER[b.agent.status];
    case 'runs':
      return a.agent.stats.runs - b.agent.stats.runs;
    case 'success':
      return a.agent.stats.successRate - b.agent.stats.successRate;
    case 'lastRun':
      // never ran sorts as the oldest
      return (a.lastRunAt ?? '').localeCompare(b.lastRunAt ?? '');
  }
}

/** Stable sort; ties fall back to the name so the order never jumps. */
export function sortRows(rows: readonly AgentRow[], key: SortKey, dir: SortDir): AgentRow[] {
  const sign = dir === 'asc' ? 1 : -1;
  return [...rows].sort(
    (a, b) => sign * compare(a, b, key) || a.agent.name.localeCompare(b.agent.name),
  );
}

export const parseSortKey = (v: unknown): SortKey | undefined =>
  typeof v === 'string' && (SORT_KEYS as readonly string[]).includes(v)
    ? (v as SortKey)
    : undefined;

/* ---------------- builder draft ---------------- */

export type AgentDraft = AgentInput;

export function emptyDraft(
  defaultPermission: PermissionLevel,
  workspaceId: string | null,
): AgentDraft {
  return {
    name: '',
    role: '',
    instructions: '',
    permissionLevel: defaultPermission,
    integrationIds: ['filesystem'],
    workspaceIds: workspaceId ? [workspaceId] : [],
    allowCommands: [],
    tags: [],
    templateId: null,
    askBefore: { ...DEFAULT_ASK_BEFORE },
    memoryScopes: ['global', 'workspace', 'agent'],
  };
}

export function draftOf(a: Agent): AgentDraft {
  return {
    id: a.id,
    name: a.name,
    role: a.role,
    instructions: a.instructions,
    permissionLevel: a.permissionLevel,
    integrationIds: [...a.integrationIds],
    workspaceIds: [...a.workspaceIds],
    allowCommands: [...a.allowCommands],
    tags: [...a.tags],
    templateId: a.templateId,
    askBefore: { ...a.askBefore },
    memoryScopes: [...a.memoryScopes],
  };
}

export type DraftErrors = Partial<Record<'name' | 'role' | 'workspaceIds', string>>;

/** What blocks saving. Names are unique (case-insensitive) so the table and pickers stay clear. */
export function validateDraft(d: AgentDraft, others: readonly Agent[]): DraftErrors {
  const e: DraftErrors = {};
  const name = d.name.trim();
  if (!name) e.name = 'Give the agent a name.';
  else if (name.length > 60) e.name = 'Keep the name under 60 characters.';
  else if (others.some((a) => a.id !== d.id && a.name.trim().toLowerCase() === name.toLowerCase()))
    e.name = `An agent called “${name}” already exists.`;
  if (d.role.length > 120) e.role = 'Keep the role under 120 characters.';
  if (d.workspaceIds.length === 0) e.workspaceIds = 'Pick at least one workspace to work in.';
  return e;
}

/** The draft as it is sent to saveAgent (trimmed, de-duplicated). */
export function cleanDraft(d: AgentDraft): AgentDraft {
  const uniq = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];
  return {
    ...d,
    name: d.name.trim(),
    role: d.role.trim(),
    tags: uniq(d.tags),
    allowCommands: uniq(d.allowCommands),
  };
}

export function isDirty(d: AgentDraft, original: AgentDraft): boolean {
  return JSON.stringify(cleanDraft(d)) !== JSON.stringify(cleanDraft(original));
}

/* ---------------- folder access tree ---------------- */

export interface AccessRow {
  path: string;
  access: FolderAccess;
  /** Protected paths are shown locked at None; they can never be granted. */
  locked: boolean;
}

/**
 * The workspace's folders (A→Z), plus a locked row for each protected path that lives inside a
 * workspace (`.env*` → `.env`). Home-folder paths like `~/.ssh` are never inside a workspace.
 */
export function accessRows(ws: Workspace, protectedPaths: readonly string[]): AccessRow[] {
  const rows: AccessRow[] = ws.folders
    .filter((f) => f.path !== '.')
    .map((f) => ({
      path: f.path,
      access: isProtectedPath(f.path, protectedPaths) ? 'none' : f.access,
      locked: isProtectedPath(f.path, protectedPaths),
    }));
  for (const p of protectedPaths) {
    if (p.startsWith('~')) continue;
    const name = p.replace(/^\*\*\//, '').replace(/\*+$/, '');
    if (!name || /[*?/]/.test(name)) continue;
    // only things that look like files/folders in a project (`.env`), not labels like “Keychains”
    if (!name.startsWith('.')) continue;
    if (!rows.some((r) => r.path === name)) rows.push({ path: name, access: 'none', locked: true });
  }
  return rows.sort((a, b) => Number(a.locked) - Number(b.locked) || a.path.localeCompare(b.path));
}

/* ---------------- permission levels (docs/ARCHITECTURE.html §7) ---------------- */

export const LEVELS: ReadonlyArray<{
  value: PermissionLevel;
  label: string;
  summary: string;
  can: string;
  asks: string;
  denied: string;
}> = [
  {
    value: 'read_only',
    label: 'Read-only',
    summary: 'Reads and searches files. Never edits, never runs commands.',
    can: 'Read, list and search files in allowed folders; web research if the tool is on.',
    asks: 'Nothing. Everything else is denied, not asked.',
    denied: 'Edits, writes, deletes, terminal commands, sending anything outside.',
  },
  {
    value: 'assisted',
    label: 'Assisted',
    summary: 'Can edit and run commands, but asks you first.',
    can: 'Everything Read-only can, plus create and edit files and run commands.',
    asks: 'Every edit, every command not on the allowlist, every external send.',
    denied: 'Protected paths, blocked commands, folders set to None.',
  },
  {
    value: 'autonomous',
    label: 'Autonomous',
    summary: 'Works on its own inside its rules. Risky actions still ask.',
    can: 'Edits in Write folders and allowlisted commands, without asking.',
    asks: 'Deletes, external sends, anything outside the workspace (and what you tick below).',
    denied: 'Protected paths, blocked commands, folders set to None.',
  },
];

export const ASK_BEFORE_ITEMS = [
  { key: 'delete', label: 'Deleting files' },
  { key: 'commands', label: 'Running terminal commands not on the allowlist' },
  { key: 'external', label: 'Sending anything outside (email, Slack, web forms)' },
  { key: 'outsideWrites', label: 'Writing outside allowed folders' },
] as const;

export type AskKey = (typeof ASK_BEFORE_ITEMS)[number]['key'];

/**
 * Why an “Always ask before” switch can't be changed at this level, or null when it's the user's
 * choice. §7: Read-only denies these actions outright; Assisted asks for all of them; Autonomous
 * always asks for deletes, external sends and outside writes, so only unlisted commands are optional.
 */
export function askLock(level: PermissionLevel, key: AskKey): 'denied' | 'required' | null {
  if (level === 'read_only') return 'denied';
  if (level === 'assisted') return 'required';
  return key === 'commands' ? null : 'required';
}
