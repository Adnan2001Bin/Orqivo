// C07: the Agents table model (rows, teams, filters, sorting) and the builder rules.
import { seedDb } from '@orqivo/mock';
import type { Agent } from '@orqivo/shared';
import { describe, expect, it } from 'vitest';
import {
  NO_TEAM,
  accessRows,
  askLock,
  buildRows,
  cleanDraft,
  draftOf,
  emptyDraft,
  filterRows,
  isDirty,
  sortRows,
  teamsOf,
  validateDraft,
} from './agent-logic';

const db = seedDb(Date.parse('2026-11-30T10:00:00.000Z'), 1);
const rows = buildRows(db.agents, db.tasks, db.templates, db.workspaces);
const names = (rs: { agent: Agent }[]) => rs.map((r) => r.agent.name);

describe('rows and teams', () => {
  it('names the team after the template the agent came from', () => {
    const dev = rows.find((r) => r.agent.id === 'dev-assistant')!;
    expect(dev.team).toBe(db.templates.find((t) => t.id === 'full-stack-team')!.name);
    expect(dev.workspaceNames).toEqual(['E-commerce', 'SaaS']);
  });

  it('agents without a template are in “No team”, listed last', () => {
    const custom = { ...db.agents[0]!, id: 'x', name: 'Zed', templateId: null };
    const r = buildRows([...db.agents, custom], [], db.templates, db.workspaces);
    expect(r.at(-1)!.team).toBe(NO_TEAM);
    expect(teamsOf(r).at(-1)).toEqual({ name: NO_TEAM, count: 1 });
  });

  it('teams count their agents, biggest first', () => {
    const teams = teamsOf(rows);
    expect(teams.reduce((n, t) => n + t.count, 0)).toBe(db.agents.length);
    expect(teams[0]!.count).toBeGreaterThanOrEqual(teams.at(-1)!.count);
  });

  it('last run is the newest start/end of the agent’s tasks', () => {
    const r = buildRows(
      [db.agents[0]!],
      [
        {
          ...db.tasks[0]!,
          agentId: db.agents[0]!.id,
          startedAt: '2026-11-01T00:00:00.000Z',
          endedAt: null,
        },
        {
          ...db.tasks[0]!,
          agentId: db.agents[0]!.id,
          startedAt: null,
          endedAt: '2026-11-20T00:00:00.000Z',
        },
      ],
      [],
      [],
    );
    expect(r[0]!.lastRunAt).toBe('2026-11-20T00:00:00.000Z');
    expect(buildRows([db.agents[0]!], [], [], [])[0]!.lastRunAt).toBeNull();
  });
});

describe('filters', () => {
  it('search matches name, role and tags', () => {
    expect(names(filterRows(rows, { q: 'tester' }))).toEqual(['Tester']);
    expect(names(filterRows(rows, { q: 'seo' }))).toEqual(['SEO Agent']);
    expect(names(filterRows(rows, { q: 'playwright' }))).toEqual(['Tester']);
    expect(filterRows(rows, { q: '  ' })).toHaveLength(rows.length);
  });

  it('workspace, permission, status and team combine', () => {
    expect(names(filterRows(rows, { workspaceId: 'marketing' })).sort()).toEqual([
      'Research Agent',
      'SEO Agent',
    ]);
    expect(names(filterRows(rows, { permission: 'read_only' })).sort()).toEqual([
      'Code Reviewer',
      'Research Agent',
    ]);
    expect(names(filterRows(rows, { workspaceId: 'marketing', permission: 'read_only' }))).toEqual([
      'Research Agent',
    ]);
    const dev = rows.find((r) => r.agent.id === 'dev-assistant')!;
    expect(filterRows(rows, { team: dev.team }).every((r) => r.team === dev.team)).toBe(true);
    const failed = rows.map((r) =>
      r.agent.id === 'tester' ? { ...r, agent: { ...r.agent, status: 'failed' as const } } : r,
    );
    expect(names(filterRows(failed, { status: 'failed' }))).toContain('Tester');
  });
});

describe('sorting', () => {
  it('sorts by name both ways', () => {
    const asc = names(sortRows(rows, 'name', 'asc'));
    expect(asc).toEqual([...asc].sort((a, b) => a.localeCompare(b)));
    expect(names(sortRows(rows, 'name', 'desc'))).toEqual([...asc].reverse());
  });

  it('sorts numbers and permission levels by value, not text', () => {
    const runs = sortRows(rows, 'runs', 'desc').map((r) => r.agent.stats.runs);
    expect(runs).toEqual([...runs].sort((a, b) => b - a));
    const perms = sortRows(rows, 'permission', 'asc').map((r) => r.agent.permissionLevel);
    expect(perms.indexOf('read_only')).toBeLessThan(perms.indexOf('assisted'));
    expect(perms.lastIndexOf('assisted')).toBeLessThan(perms.indexOf('autonomous'));
  });

  it('puts agents that need you first when sorting by status', () => {
    const r = rows.map((x, i) =>
      i === rows.length - 1
        ? { ...x, agent: { ...x.agent, status: 'needs_approval' as const } }
        : x,
    );
    expect(sortRows(r, 'status', 'asc')[0]!.agent.status).toBe('needs_approval');
  });

  it('ties keep a stable A→Z order and the input is not mutated', () => {
    const before = names(rows);
    const byTeam = sortRows(rows, 'team', 'asc');
    for (let i = 1; i < byTeam.length; i++) {
      const [a, b] = [byTeam[i - 1]!, byTeam[i]!];
      if (a.team === b.team) expect(a.agent.name.localeCompare(b.agent.name)).toBeLessThan(0);
    }
    expect(names(rows)).toEqual(before);
  });
});

describe('builder draft', () => {
  it('a new draft starts at the default permission, with safe ask-before switches', () => {
    const d = emptyDraft('read_only', 'ecommerce');
    expect(d.permissionLevel).toBe('read_only');
    expect(d.workspaceIds).toEqual(['ecommerce']);
    expect(Object.values(d.askBefore).every(Boolean)).toBe(true);
  });

  it('blocks save without a name, and names must be unique', () => {
    const d = emptyDraft('read_only', 'ecommerce');
    expect(validateDraft(d, db.agents).name).toMatch(/name/);
    expect(validateDraft({ ...d, name: '   ' }, db.agents).name).toBeTruthy();
    expect(validateDraft({ ...d, name: 'tester' }, db.agents).name).toMatch(/already exists/);
    expect(validateDraft({ ...d, name: 'Docs Helper' }, db.agents)).toEqual({});
    // editing an agent keeps its own name
    const tester = draftOf(db.agents.find((a) => a.id === 'tester')!);
    expect(validateDraft(tester, db.agents)).toEqual({});
  });

  it('needs a workspace and a short role', () => {
    const d = { ...emptyDraft('assisted', null), name: 'A' };
    expect(validateDraft(d, []).workspaceIds).toBeTruthy();
    expect(
      validateDraft({ ...d, workspaceIds: ['x'], role: 'r'.repeat(121) }, []).role,
    ).toBeTruthy();
  });

  it('cleans and compares drafts', () => {
    const d = draftOf(db.agents[0]!);
    expect(isDirty(d, draftOf(db.agents[0]!))).toBe(false);
    expect(isDirty({ ...d, name: `${d.name}  ` }, d)).toBe(false);
    expect(isDirty({ ...d, permissionLevel: 'autonomous' }, d)).toBe(true);
    expect(cleanDraft({ ...d, tags: ['a', ' a ', ''], allowCommands: ['ls', 'ls'] })).toMatchObject(
      {
        tags: ['a'],
        allowCommands: ['ls'],
      },
    );
  });
});

describe('folder access tree', () => {
  const protectedPaths = db.settings.security.protectedPaths;

  it('shows the workspace folders plus a locked .env row', () => {
    const ws = db.workspaces.find((w) => w.id === 'ecommerce')!;
    const rs = accessRows(ws, protectedPaths);
    expect(rs.filter((r) => !r.locked).map((r) => r.path)).toEqual([
      'api',
      'docs',
      'payments',
      'src',
      'tests',
    ]);
    expect(rs.at(-1)).toEqual({ path: '.env', access: 'none', locked: true });
    // home-folder paths and labels never show up inside a workspace
    expect(rs.some((r) => r.path.includes('ssh') || r.path === 'Keychains')).toBe(false);
  });

  it('a protected folder that was granted somehow is shown locked at None', () => {
    const ws = {
      ...db.workspaces[0]!,
      folders: [{ path: 'config/.env.local', access: 'write' as const }],
    };
    expect(accessRows(ws, protectedPaths)[0]).toMatchObject({ access: 'none', locked: true });
  });
});

describe('always ask before', () => {
  it('follows the level rules from §7', () => {
    expect(askLock('read_only', 'commands')).toBe('denied');
    expect(askLock('assisted', 'delete')).toBe('required');
    expect(askLock('autonomous', 'delete')).toBe('required');
    expect(askLock('autonomous', 'external')).toBe('required');
    expect(askLock('autonomous', 'commands')).toBeNull();
  });
});
