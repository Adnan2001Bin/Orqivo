// Scenarios on the virtual clock (C03 Done-when: S1 approve + deny, S3, S5), plus the engine rules
// the UI relies on: cancel, timeouts, retry, Stop all, queueing, determinism, persistence, reset.
import { describe, expect, it } from 'vitest';
import { MockClient, VirtualClock, memoryStorage } from '../src';
import { MIN, T0, compact, flush, makeClient, types } from './helpers';

async function openQuestion(client: MockClient, taskId: string) {
  const q = (await client.listTaskEvents(taskId)).filter((e) => e.type === 'question').at(-1);
  if (q?.type !== 'question') throw new Error('no question');
  return q;
}

describe('S1 · analyze furniture project', () => {
  it('approve: stream → tools → question → approval → file changes → report', async () => {
    const { client, clock, controls } = makeClient();
    const { taskId } = controls.runScenario('s1');
    expect(taskId).toBe('T-143');
    clock.advanceBy(MIN);
    let t = await client.getTask(taskId!);
    expect(t.status).toBe('needs_input');
    const q = await openQuestion(client, taskId!);
    expect(q.options).toEqual(['Checkout first', 'Whole store']);

    await client.answerQuestion(taskId!, q.questionId, 'Checkout first');
    clock.advanceBy(MIN);
    t = await client.getTask(taskId!);
    expect(t.status).toBe('needs_approval');
    const [approval] = await client.listApprovals({ status: 'pending' });
    expect(approval).toMatchObject({ taskId, kind: 'edit', risk: 'medium' });
    expect(approval!.files.map((f) => f.path)).toEqual([
      'src/checkout/Checkout.tsx',
      'src/lib/price.ts',
      'src/lib/price.test.ts',
    ]);

    await client.decideApproval(approval!.id, { decision: 'approve' });
    clock.advanceBy(2 * MIN);
    t = await client.getTask(taskId!);
    expect(t.status).toBe('completed');
    expect(t.changedFiles).toHaveLength(3);
    expect(t.result).toMatch(/Five most important improvements/);
    expect(t.usage?.inputTokens).toBe(90_000);

    const s1Events = await client.listTaskEvents(taskId!);
    // the plan moves through its 7 steps and ends with every item done
    const plans = s1Events.filter((e) => e.type === 'plan');
    expect(plans.length).toBeGreaterThanOrEqual(7);
    const last = plans.at(-1)!;
    expect(last.type === 'plan' && last.items.every((i) => i.status === 'done')).toBe(true);
    expect(t.changedFiles[0]?.diff).toMatch(/sumLineItems/);

    const seq = compact(types(s1Events).filter((x) => x !== 'plan'));
    expect(seq).toEqual([
      'message.user',
      'status:running',
      'message.delta',
      'tool.use',
      'tool.result',
      'tool.use',
      'tool.result',
      'tool.use',
      'tool.result',
      'tool.use',
      'tool.result',
      'usage',
      'question',
      'status:needs_input',
      'question.answer',
      'status:running',
      'message.delta',
      'permission.request',
      'status:needs_approval',
      'status:running',
      'file.changed',
      'tool.use',
      'tool.result',
      'message.delta',
      'usage',
      'result',
      'status:completed',
    ]);
    // events are numbered 1..n with no gaps
    const events = await client.listTaskEvents(taskId!);
    expect(events.map((e) => e.seq)).toEqual(events.map((_, i) => i + 1));
    // side effects: a memory suggestion, an audit trail, a completion notification
    expect(
      (await client.listMemories({ status: 'suggested' })).some(
        (m) => m.source.kind === 'task' && m.source.taskId === taskId,
      ),
    ).toBe(true);
    expect(
      (await client.listAuditLog()).some(
        (l) => l.taskId === taskId && l.decision === 'approved' && l.by === 'user',
      ),
    ).toBe(true);
    expect((await client.listNotifications())[0]).toMatchObject({
      kind: 'task_completed',
      href: `/tasks/${taskId}`,
    });
  });

  it('deny with a note: the agent adapts, nothing is changed', async () => {
    const { client, clock, controls } = makeClient();
    const { taskId } = controls.runScenario('s1');
    clock.advanceBy(MIN);
    await client.answerQuestion(
      taskId!,
      (await openQuestion(client, taskId!)).questionId,
      'Whole store',
    );
    clock.advanceBy(MIN);
    const [approval] = await client.listApprovals({ status: 'pending' });
    const decided = await client.decideApproval(approval!.id, {
      decision: 'deny',
      note: 'Not before the release',
    });
    expect(decided).toMatchObject({
      status: 'denied',
      decidedBy: 'user',
      note: 'Not before the release',
    });
    clock.advanceBy(2 * MIN);
    const t = await client.getTask(taskId!);
    expect(t.status).toBe('completed');
    expect(t.changedFiles).toEqual([]);
    expect(t.result).toMatch(/No files were changed/);
    const text = (await client.listTaskEvents(taskId!))
      .flatMap((e) => (e.type === 'message.delta' ? [e.text] : []))
      .join('');
    expect(text).toContain('Not before the release');
    expect(text).toContain('whole store');
  });

  it('always allow saves a rule', async () => {
    const { client, clock, controls } = makeClient();
    const { taskId } = controls.runScenario('s1');
    clock.advanceBy(MIN);
    await client.answerQuestion(
      taskId!,
      (await openQuestion(client, taskId!)).questionId,
      'Checkout first',
    );
    clock.advanceBy(MIN);
    const [approval] = await client.listApprovals({ status: 'pending' });
    await client.decideApproval(approval!.id, { decision: 'always_allow' });
    expect((await client.listRules())[0]).toMatchObject({
      agentId: 'dev-assistant',
      workspaceId: 'ecommerce',
      kind: 'edit',
      pattern: 'src/**',
      sourceApprovalId: approval!.id,
    });
  });

  it('an unanswered approval auto-denies after the timeout', async () => {
    const { client, clock, controls } = makeClient();
    const { taskId } = controls.runScenario('s1');
    clock.advanceBy(MIN);
    await client.answerQuestion(
      taskId!,
      (await openQuestion(client, taskId!)).questionId,
      'Checkout first',
    );
    clock.advanceBy(MIN);
    const [approval] = await client.listApprovals({ status: 'pending' });
    clock.advanceBy(24 * 60 * MIN);
    expect(await client.getApproval(approval!.id)).toMatchObject({
      status: 'expired',
      decidedBy: 'timeout',
    });
    clock.advanceBy(2 * MIN);
    expect((await client.getTask(taskId!)).changedFiles).toEqual([]);
  });

  it('cancel stops the scenario: no more events, open approvals are closed', async () => {
    const { client, clock, controls } = makeClient();
    const { taskId } = controls.runScenario('s1');
    clock.advanceBy(MIN);
    await client.answerQuestion(
      taskId!,
      (await openQuestion(client, taskId!)).questionId,
      'Checkout first',
    );
    clock.advanceBy(MIN);
    const [approval] = await client.listApprovals({ status: 'pending' });
    const t = await client.cancelTask(taskId!);
    expect(t.status).toBe('cancelled');
    const count = (await client.listTaskEvents(taskId!)).length;
    clock.advanceBy(10 * MIN);
    expect(await client.listTaskEvents(taskId!)).toHaveLength(count);
    expect((await client.getApproval(approval!.id)).status).toBe('denied');
    await expect(client.decideApproval(approval!.id, { decision: 'approve' })).rejects.toThrow(
      /already denied/,
    );
  });

  it('is deterministic: same seed, same steps → identical events', async () => {
    const run = async () => {
      const { client, clock, controls } = makeClient({ seed: 7 });
      const { taskId } = controls.runScenario('s1');
      clock.advanceBy(MIN);
      await client.answerQuestion(
        taskId!,
        (await openQuestion(client, taskId!)).questionId,
        'Checkout first',
      );
      clock.advanceBy(MIN);
      const [a] = await client.listApprovals({ status: 'pending' });
      await client.decideApproval(a!.id, { decision: 'approve' });
      clock.advanceBy(2 * MIN);
      return JSON.stringify(await client.listTaskEvents(taskId!));
    };
    expect(await run()).toBe(await run());
  });
});

describe('S3 · File Organizer blocked by policy', () => {
  it('fails with a policy denial and an audit entry; retry succeeds once the folder is writable', async () => {
    const { client, clock, controls } = makeClient();
    const { taskId } = controls.runScenario('s3');
    clock.advanceBy(MIN);
    const t = await client.getTask(taskId!);
    expect(t.status).toBe('failed');
    expect(t.error).toMatch(/Permission denied: Downloads is read-only/);
    const events = await client.listTaskEvents(taskId!);
    expect(events.find((e) => e.type === 'tool.result' && !e.ok)).toBeTruthy();
    expect(events.find((e) => e.type === 'error')).toMatchObject({ code: 'policy_denied' });
    expect((await client.listAuditLog())[0]).toMatchObject({
      taskId,
      decision: 'denied',
      by: 'policy',
    });

    // retry without changing anything fails again
    const again = await client.retryTask(taskId!);
    clock.advanceBy(MIN);
    expect((await client.getTask(again.id)).status).toBe('failed');

    // grant write access to Downloads, retry → success
    await client.setFolderAccess('personal', 'Downloads', 'write');
    const fixed = await client.retryTask(taskId!);
    clock.advanceBy(MIN);
    const done = await client.getTask(fixed.id);
    expect(done.status).toBe('completed');
    expect(done.changedFiles.map((f) => f.path)).toEqual([
      'Downloads/2026-11',
      'Downloads/2026-10',
    ]);
  });

  it('retrying the seeded failed task T-138 replays S3', async () => {
    const { client, clock } = makeClient();
    const t = await client.retryTask('T-138');
    clock.advanceBy(MIN);
    expect(await client.getTask(t.id)).toMatchObject({
      title: 'Sort Downloads folder',
      status: 'failed',
    });
  });
});

describe('S5 · Blog pipeline workflow run', () => {
  it('nodes progress; the approval node waits; approve → publish → succeeded', async () => {
    const { client, clock, controls } = makeClient();
    const { runId } = controls.runScenario('s5');
    clock.advanceBy(MIN);
    let run = await client.getWorkflowRun(runId!);
    expect(run.status).toBe('waiting_approval');
    expect(run.nodes.research).toMatchObject({ status: 'succeeded' });
    expect(run.nodes.write).toMatchObject({ status: 'succeeded' });
    expect(run.nodes.approve).toMatchObject({ status: 'waiting' });
    expect(run.nodes.publish).toMatchObject({ status: 'pending' });
    // every agent node became a normal task (logs, approvals and monitoring for free)
    const research = await client.getTask(run.nodes.research!.taskId!);
    expect(research).toMatchObject({
      trigger: 'workflow',
      triggerLabel: 'Blog post pipeline',
      workflowRunId: runId,
      status: 'completed',
    });
    const approval = await client.getApproval(run.nodes.approve!.approvalId!);
    expect(approval).toMatchObject({
      kind: 'workflow',
      workflowRunId: runId,
      taskId: null,
      status: 'pending',
    });

    await client.decideApproval(approval.id, { decision: 'approve' });
    clock.advanceBy(MIN);
    run = await client.getWorkflowRun(runId!);
    expect(run.status).toBe('succeeded');
    expect(run.nodes.publish).toMatchObject({
      status: 'succeeded',
      output: expect.stringContaining('fs.write: content/2026-11-30.md'),
    });
  });

  it('deny at the approval node fails the run and skips publish', async () => {
    const { client, clock, controls } = makeClient();
    const { runId } = controls.runScenario('s5');
    clock.advanceBy(MIN);
    const run = await client.getWorkflowRun(runId!);
    await client.decideApproval(run.nodes.approve!.approvalId!, {
      decision: 'deny',
      note: 'Too long',
    });
    clock.advanceBy(MIN);
    const after = await client.getWorkflowRun(runId!);
    expect(after.status).toBe('failed');
    expect(after.error).toMatch(/Rejected/);
    expect(after.nodes.publish!.status).toBe('skipped');
  });

  it('cancelling an agent task of a running workflow cancels the run', async () => {
    const { client, clock, controls } = makeClient();
    const { runId } = controls.runScenario('s5');
    clock.advanceBy(500);
    const run = await client.getWorkflowRun(runId!);
    await client.cancelTask(run.nodes.research!.taskId!);
    clock.advanceBy(5 * MIN);
    expect((await client.getWorkflowRun(runId!)).status).toBe('cancelled');
  });
});

describe('other scenarios', () => {
  it('S2 uses the saved rule (no approval needed) and completes', async () => {
    const { client, clock, controls } = makeClient();
    const { taskId } = controls.runScenario('s2');
    clock.advanceBy(2 * MIN);
    expect((await client.getTask(taskId!)).status).toBe('completed');
    expect(await client.listApprovals({ status: 'pending' })).toHaveLength(4); // only the seeded ones
    expect((await client.listAuditLog()).some((l) => l.taskId === taskId && l.by === 'rule')).toBe(
      true,
    );
  });

  it('S4 asks to run npm test; deny → reviews without tests', async () => {
    const { client, clock, controls } = makeClient();
    const { taskId } = controls.runScenario('s4');
    clock.advanceBy(MIN);
    const [a] = await client.listApprovals({ status: 'pending' });
    expect(a).toMatchObject({ taskId, kind: 'command', command: 'npm test', risk: 'low' });
    await client.decideApproval(a!.id, { decision: 'deny' });
    clock.advanceBy(MIN);
    expect((await client.getTask(taskId!)).result).toMatch(/Tests were not run/);
  });

  it('S6 waits for 09:00, then runs', async () => {
    const { client, clock, controls } = makeClient();
    const { taskId } = controls.runScenario('s6');
    clock.advanceBy(60 * MIN);
    expect((await client.getTask(taskId!)).status).toBe('queued');
    expect(controls.skipAhead()).toBe(true);
    expect(new Date(clock.now()).getHours()).toBe(9);
    clock.advanceBy(MIN);
    expect((await client.getTask(taskId!)).status).toBe('completed');
  });

  it('S7 expires the GitHub token; reconnect fixes it', async () => {
    const { client, controls } = makeClient();
    controls.runScenario('s7');
    expect((await client.listIntegrations()).find((i) => i.id === 'github')?.status).toBe(
      'expired',
    );
    expect((await client.listNotifications())[0]).toMatchObject({ kind: 'integration' });
    expect((await client.connectIntegration('github')).status).toBe('connected');
  });

  it('a seeded approval (A-2) resumes its task and moves the PR review run on', async () => {
    const { client, clock } = makeClient();
    await client.decideApproval('A-2', { decision: 'approve' });
    clock.advanceBy(MIN);
    expect((await client.getTask('T-141')).status).toBe('completed');
    expect((await client.getWorkflowRun('wr-2')).status).toBe('succeeded');
  });

  it('createTask runs the generic flow; an Assisted agent asks before writing', async () => {
    const { client, clock } = makeClient();
    const t = await client.createTask({
      agentId: 'dev-assistant',
      workspaceId: 'ecommerce',
      prompt: 'Add a FAQ page',
    });
    clock.advanceBy(MIN);
    expect((await client.getTask(t.id)).status).toBe('needs_approval');
    const a = (await client.listApprovals({ status: 'pending' })).find((x) => x.taskId === t.id)!;
    await client.decideApproval(a.id, { decision: 'approve' });
    clock.advanceBy(MIN);
    const done = await client.getTask(t.id);
    expect(done.status).toBe('completed');
    expect(done.changedFiles).toHaveLength(1);
    // a follow-up message continues the finished session
    await client.sendMessage(t.id, 'Now explain it');
    clock.advanceBy(MIN);
    const events = await client.listTaskEvents(t.id);
    expect(
      events
        .filter((e) => e.type === 'message.user')
        .map((e) => (e.type === 'message.user' ? e.text : '')),
    ).toEqual(['Add a FAQ page', 'Now explain it']);
    expect((await client.getTask(t.id)).status).toBe('completed');
  });

  it('a read-only agent never writes', async () => {
    const { client, clock } = makeClient();
    const t = await client.createTask({
      agentId: 'research-agent',
      workspaceId: 'marketing',
      prompt: 'Update the pricing research',
    });
    clock.advanceBy(MIN);
    expect(await client.getTask(t.id)).toMatchObject({ status: 'completed', changedFiles: [] });
  });
});

describe('engine rules', () => {
  it('Stop all cancels every running or waiting task and pauses schedules', async () => {
    const { client, clock, controls } = makeClient();
    controls.runScenario('s1');
    controls.runScenario('s5');
    clock.advanceBy(10_000);
    const { cancelledTaskIds } = await client.stopAll();
    expect(cancelledTaskIds).toEqual(
      expect.arrayContaining(['T-142', 'T-141', 'T-140', 'T-139', 'T-143']),
    );
    const tasks = await client.listTasks();
    expect(
      tasks.filter((t) =>
        ['running', 'queued', 'needs_approval', 'needs_input'].includes(t.status),
      ),
    ).toEqual([]);
    expect(await client.listApprovals({ status: 'pending' })).toEqual([]);
    expect((await client.getWorkflow('blog-pipeline')).enabled).toBe(false);
    expect((await client.listAuditLog())[0]).toMatchObject({ decision: 'stopped', by: 'user' });
    const n = (await client.listTasks()).length;
    clock.advanceBy(60 * MIN);
    expect(await client.listTasks()).toHaveLength(n);
  });

  it('respects the parallel session limit: extra tasks queue until a slot frees', async () => {
    const { client, clock } = makeClient();
    await client.saveSettings({ limits: { maxParallelSessions: 1 } });
    const a = await client.createTask({
      agentId: 'research-agent',
      workspaceId: 'marketing',
      prompt: 'Summarize trends',
    });
    const b = await client.createTask({
      agentId: 'research-agent',
      workspaceId: 'marketing',
      prompt: 'List competitors',
    });
    clock.advanceBy(100);
    expect((await client.getTask(a.id)).status).toBe('running');
    expect((await client.getTask(b.id)).status).toBe('queued');
    clock.advanceBy(MIN);
    await flush();
    clock.advanceBy(MIN);
    expect((await client.getTask(a.id)).status).toBe('completed');
    expect((await client.getTask(b.id)).status).toBe('completed');
  });

  it('streams live events to subscribers and announces changes', async () => {
    const { client, clock, controls } = makeClient();
    const seen: string[] = [];
    const off = client.subscribe((e) =>
      seen.push(e.type === 'task.event' ? e.event.type : `changed:${e.entity}`),
    );
    controls.runScenario('s3');
    clock.advanceBy(MIN);
    off();
    expect(seen).toContain('tool.use');
    expect(seen).toContain('changed:tasks');
    expect(seen).toContain('changed:audit');
    const n = seen.length;
    controls.runScenario('s3');
    clock.advanceBy(MIN);
    expect(seen).toHaveLength(n);
  });

  it('persists to storage; a reload marks interrupted tasks; Reset restores the seed', async () => {
    const storage = memoryStorage();
    const first = makeClient({ storage });
    const created = await first.client.createTask({
      agentId: 'tester',
      workspaceId: 'saas',
      prompt: 'Add a login test',
    });
    await first.client.deleteAgent('seo-agent');
    first.clock.advanceBy(100);
    await flush();

    const second = new MockClient({ clock: new VirtualClock(T0 + MIN), latency: 0, storage });
    expect((await second.listAgents()).map((a) => a.id)).not.toContain('seo-agent');
    const reloaded = await second.getTask(created.id);
    expect(reloaded.status).toBe('cancelled');
    expect(reloaded.error).toMatch(/Interrupted/);

    second.controls.reset();
    expect(await second.listAgents()).toHaveLength(6);
    expect((await second.listTasks()).map((t) => t.id)).not.toContain(created.id);
  });

  it('dev controls switch the runtime pill and the plan', async () => {
    const { client, controls } = makeClient();
    controls.setRuntimeState('not_signed_in');
    expect(await client.getRuntimeStatus()).toMatchObject({
      state: 'not_signed_in',
      message: expect.stringMatching(/not signed in/),
    });
    controls.setPlan('free');
    expect(await client.getEntitlements()).toMatchObject({
      plan: 'free',
      limits: { activeSchedules: 3, historyDays: 30 },
    });
    controls.inject('question');
    expect((await client.listTasks({ status: ['needs_input'] })).length).toBe(1);
  });

  it('instant speed: waits take no virtual time', async () => {
    const clock = new VirtualClock(T0);
    const client = new MockClient({
      clock,
      latency: 0,
      storage: memoryStorage(),
      speed: 'instant',
    });
    const { taskId } = client.controls.runScenario('s3');
    clock.advanceBy(0);
    expect((await client.getTask(taskId!)).status).toBe('failed');
    expect(clock.now()).toBe(T0);
  });
});
