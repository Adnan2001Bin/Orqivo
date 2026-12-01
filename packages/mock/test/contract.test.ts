// Contract: every MockClient response validates against its zod schema in @orqivo/shared.
// The real Local Core (Phase 2) must pass the same checks.
import {
  Agent,
  Approval,
  DEFAULT_ASK_BEFORE,
  TaskEvent,
  Memory,
  QUERY_SCHEMAS,
  Settings,
  Task,
  Workflow,
  WorkflowRun,
  type OrqivoClient,
} from '@orqivo/shared';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { MIN, flush, makeClient } from './helpers';

type QueryName = keyof typeof QUERY_SCHEMAS;

/** Arguments for each query (ids from the seed). */
const ARGS: Record<QueryName, unknown[]> = {
  listWorkspaces: [],
  getWorkspace: ['ecommerce'],
  listAgents: [],
  getAgent: ['dev-assistant'],
  listTasks: [],
  getTask: ['T-142'],
  listTaskEvents: ['T-142'],
  listApprovals: [],
  getApproval: ['A-1'],
  listRules: [],
  listWorkflows: [],
  getWorkflow: ['blog-pipeline'],
  listWorkflowRuns: [],
  getWorkflowRun: ['wr-2'],
  listMemories: [],
  listIntegrations: [],
  listTemplates: [],
  getSettings: [],
  getEntitlements: [],
  getRuntimeStatus: [],
  getMetrics: ['7d'],
  listAuditLog: [],
  listNotifications: [],
  browseFolders: [],
};

async function validateAll(client: OrqivoClient): Promise<string[]> {
  const problems: string[] = [];
  for (const name of Object.keys(QUERY_SCHEMAS) as QueryName[]) {
    const schema = QUERY_SCHEMAS[name] as z.ZodType;
    const fn = client[name] as (...a: unknown[]) => Promise<unknown>;
    const value = await fn.apply(client, ARGS[name]);
    const res = schema.safeParse(value);
    if (!res.success) {
      problems.push(
        `${name}: ${res.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join('.')} ${i.message}`)
          .join(' | ')}`,
      );
    }
  }
  for (const range of ['today', '30d'] as const) {
    const res = QUERY_SCHEMAS.getMetrics.safeParse(await client.getMetrics(range));
    if (!res.success) problems.push(`getMetrics(${range}): ${res.error.issues[0]?.message}`);
  }
  for (const t of await client.listTasks()) {
    const res = QUERY_SCHEMAS.listTaskEvents.safeParse(await client.listTaskEvents(t.id));
    if (!res.success) problems.push(`listTaskEvents(${t.id}): ${res.error.issues[0]?.message}`);
  }
  return problems;
}

describe('contract: MockClient ↔ @orqivo/shared schemas', () => {
  it('covers every query of OrqivoClient', () => {
    expect(Object.keys(ARGS).sort()).toEqual(Object.keys(QUERY_SCHEMAS).sort());
  });

  it('every query on the seed data validates', async () => {
    const { client } = makeClient();
    expect(await validateAll(client)).toEqual([]);
  });

  it('seed mirrors the wireframes: 6 agents, 5 workspaces, T-142 and the Blog post pipeline', async () => {
    const { client } = makeClient();
    expect(await client.listAgents()).toHaveLength(6);
    expect((await client.listWorkspaces()).map((w) => w.name)).toEqual([
      'E-commerce',
      'SaaS',
      'Marketing',
      'Company site',
      'Personal',
    ]);
    const ids = (await client.listTasks()).map((t) => t.id);
    for (const id of ['T-135', 'T-136', 'T-137', 'T-138', 'T-139', 'T-140', 'T-141', 'T-142'])
      expect(ids).toContain(id);
    expect((await client.getWorkflow('blog-pipeline')).name).toBe('Blog post pipeline');
    const m = await client.getMetrics('7d');
    expect(m.perDay).toHaveLength(7);
    expect(m.kpis.completed).toBe(247);
    expect(m.kpis.failed).toBe(9);
    expect((await client.getEntitlements()).plan).toBe('free_beta');
    // the default connection is the user's own API key; only a masked hint is stored
    const s = await client.getSettings();
    expect(s.connection.mode).toBe('api_key');
    expect(s.connection.apiKeyHint).toMatch(/•/);
  });

  it('everything still validates after every scenario has run', async () => {
    const { client, clock, controls } = makeClient();
    for (const id of ['s1', 's2', 's3', 's4', 's5', 's6', 's7']) controls.runScenario(id);
    clock.advanceBy(5 * MIN);
    for (const q of (await client.listTasks()).flatMap((t) => [t.id])) {
      const events = await client.listTaskEvents(q);
      const open = events.filter((e) => e.type === 'question').at(-1);
      if (
        open?.type === 'question' &&
        !events.some((e) => e.type === 'question.answer' && e.questionId === open.questionId)
      ) {
        await client.answerQuestion(q, open.questionId, 'Checkout first');
      }
    }
    for (const a of await client.listApprovals({ status: 'pending' }))
      await client.decideApproval(a.id, { decision: 'approve' });
    clock.advanceBy(30 * 60 * MIN);
    expect(await validateAll(client)).toEqual([]);
  });

  it('command results validate too', async () => {
    const { client } = makeClient();
    expect(
      Task.safeParse(
        await client.createTask({
          agentId: 'tester',
          workspaceId: 'saas',
          prompt: 'Add a test for login',
        }),
      ).success,
    ).toBe(true);
    expect(
      Approval.safeParse(await client.decideApproval('A-2', { decision: 'approve' })).success,
    ).toBe(true);
    const agent = await client.saveAgent({
      name: 'Release Notes Writer',
      role: 'Writes release notes',
      instructions: 'Summarize merged PRs.',
      permissionLevel: 'read_only',
      integrationIds: ['github'],
      workspaceIds: ['ecommerce'],
      allowCommands: [],
      tags: [],
      templateId: null,
      askBefore: DEFAULT_ASK_BEFORE,
      memoryScopes: ['global'],
    });
    expect(Agent.safeParse(agent).success).toBe(true);
    expect(agent.id).toBe('release-notes-writer');
    expect(
      Memory.safeParse(
        await client.saveMemory({
          scope: 'global',
          workspaceId: null,
          agentId: null,
          content: 'Use UK spelling',
          pinned: false,
          status: 'saved',
        }),
      ).success,
    ).toBe(true);
    expect(
      Settings.safeParse(await client.saveSettings({ limits: { maxParallelSessions: 4 } })).success,
    ).toBe(true);
    expect(WorkflowRun.safeParse(await client.runWorkflow('pr-review')).success).toBe(true);
    const installed = await client.installTemplate({
      templateId: 'research-desk',
      workspaceId: 'marketing',
    });
    expect(installed.agents).toHaveLength(3);
    expect(installed.workflows.every((w) => Workflow.safeParse(w).success)).toBe(true);
  });

  it('invalid input is rejected with a clear error', async () => {
    const { client } = makeClient();
    await expect(client.getTask('T-999')).rejects.toThrow(/not found/);
    await expect(client.saveSettings({ limits: { maxParallelSessions: 0 } })).rejects.toThrow(
      /maxParallelSessions/,
    );
    await expect(
      client.saveMemory({
        scope: 'workspace',
        workspaceId: null,
        agentId: null,
        content: 'x',
        pinned: false,
        status: 'saved',
      }),
    ).rejects.toThrow(/workspace/);
    await expect(
      client.saveWorkflow({
        name: 'Loop',
        description: '',
        enabled: true,
        trigger: { type: 'manual' },
        inputs: {},
        workspaceId: 'ecommerce',
        nodes: [
          { id: 'a', type: 'notify', label: 'A', message: 'a', position: { x: 0, y: 0 } },
          { id: 'b', type: 'notify', label: 'B', message: 'b', position: { x: 0, y: 0 } },
        ],
        edges: [
          ['a', 'b'],
          ['b', 'a'],
        ],
      }),
    ).rejects.toThrow(/cycle/);
    await client.decideApproval('A-2', { decision: 'approve' });
    await expect(client.decideApproval('A-2', { decision: 'deny' })).rejects.toThrow(
      /already approved/,
    );
  });
});

describe('agents (C07)', () => {
  const draft = {
    name: 'Docs Helper',
    role: 'Explains code',
    instructions: 'Answer briefly. Cite file paths.',
    permissionLevel: 'assisted' as const,
    integrationIds: ['filesystem'],
    workspaceIds: ['ecommerce'],
    allowCommands: [],
    tags: [],
    templateId: null,
    askBefore: DEFAULT_ASK_BEFORE,
    memoryScopes: ['global' as const],
  };

  it('protected paths can never be granted', async () => {
    const { client } = makeClient();
    await expect(client.setFolderAccess('ecommerce', '.env', 'read')).rejects.toThrow(/protected/);
    await expect(client.setFolderAccess('ecommerce', 'config/.env.local', 'write')).rejects.toThrow(
      /protected/,
    );
    // “None” is always allowed, and normal folders still work
    await expect(client.setFolderAccess('ecommerce', '.env', 'none')).resolves.toBeTruthy();
    const ws = await client.setFolderAccess('ecommerce', 'docs', 'write');
    expect(ws.folders.find((f) => f.path === 'docs')?.access).toBe('write');
    const audit = await client.listAuditLog();
    expect(audit.some((a) => a.decision === 'denied' && /protected/.test(a.action))).toBe(true);
  });

  it('a test run streams valid events, blocks changes and creates no task', async () => {
    const { client, clock } = makeClient();
    const events: TaskEvent[] = [];
    client.subscribe((e) => {
      if (e.type === 'task.event') events.push(e.event);
    });
    const tasksBefore = (await client.listTasks()).length;
    const { testId } = await client.testAgent({
      agent: draft,
      workspaceId: 'ecommerce',
      prompt: 'Fix the checkout total',
    });
    await flush();
    clock.advanceBy(MIN);
    const mine = events.filter((e) => e.taskId === testId);
    expect(mine.every((e) => TaskEvent.safeParse(e).success)).toBe(true);
    expect(mine.map((e) => e.seq)).toEqual(mine.map((_, i) => i + 1));
    expect(mine.at(-1)).toMatchObject({ type: 'status', status: 'completed' });
    const blocked = mine.find((e) => e.type === 'tool.result' && !e.ok);
    expect(blocked).toMatchObject({ summary: expect.stringMatching(/read-only/) });
    expect((await client.listTasks()).length).toBe(tasksBefore);
    expect(
      (await client.listApprovals({ status: 'pending' })).every((a) => a.taskId !== testId),
    ).toBe(true);
  });

  it('a test run rejects an empty prompt', async () => {
    const { client } = makeClient();
    await expect(
      client.testAgent({ agent: draft, workspaceId: 'ecommerce', prompt: '' }),
    ).rejects.toThrow(/prompt/);
  });
});
