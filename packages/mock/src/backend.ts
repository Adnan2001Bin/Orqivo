// The mock "Local Core": owns the data, emits events, applies policy decisions and runs scenarios.
// MockClient wraps it with latency and copies; scenarios drive it through the helpers below.
import {
  AgentInput,
  Settings,
  TERMINAL_TASK_STATUSES,
  WorkflowInput,
  limitsFor,
  rulePatternFor,
  type Agent,
  type Approval,
  type ApprovalDecision,
  type AuditEntry,
  type ClientEvent,
  type EntityKind,
  type Entitlements,
  type FileChange,
  type Integration,
  type Metrics,
  type MetricsRange,
  type Notification,
  type SettingsPatch,
  type Task,
  type TaskEvent,
  type TaskStatus,
  type Workflow,
  type WorkflowRun,
} from '@orqivo/shared';
import type { VirtualClock } from './clock';
import { DB_VERSION, nextId, type MockDb } from './db';
import { ScenarioEngine, type DecisionResult, type ScenarioGen } from './engine';
import type { Rng } from './rng';
import { seedDb, seedFirstRun } from './seed';
import type { StorageLike } from './storage';

export class MockError extends Error {
  constructor(
    readonly code: 'not_found' | 'invalid' | 'conflict' | 'forbidden',
    message: string,
  ) {
    super(message);
    this.name = 'MockError';
  }
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type NewEvent = DistributiveOmit<TaskEvent, 'taskId' | 'seq' | 'at'>;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const isTerminal = (s: TaskStatus) => TERMINAL_TASK_STATUSES.includes(s);

export interface BackendOptions {
  clock: VirtualClock;
  rng: Rng;
  seed: number;
  storage: StorageLike;
  storageKey: string;
}

export class Backend {
  db: MockDb;
  readonly clock: VirtualClock;
  readonly rng: Rng;
  readonly engine: ScenarioEngine;
  private readonly listeners = new Set<(e: ClientEvent) => void>();
  private readonly expiryTimers = new Map<string, number>();
  private saveQueued = false;
  /** Tasks waiting for a free session slot, with the scenario to run when one frees up. */
  private readonly queue: { taskId: string; start: () => void }[] = [];
  /** Set by the client: builds the follow-up scenario for seeded approvals and messages. */
  resumeScenario: ((taskId: string, result: DecisionResult) => ScenarioGen) | null = null;

  constructor(private readonly opts: BackendOptions) {
    this.clock = opts.clock;
    this.rng = opts.rng;
    this.engine = new ScenarioEngine(opts.clock, {
      onCrash: (taskIds, runId, error) => {
        const message = error instanceof Error ? error.message : String(error);
        for (const id of taskIds) this.failTask(id, `Scenario error: ${message}`, 'scenario_error');
        if (runId) this.patchRun(runId, { status: 'failed', error: message, endedAt: this.now() });
      },
    });
    this.db = this.load();
    this.recoverInterrupted();
    this.scheduleExpiries();
  }

  /* ---------------- persistence ---------------- */

  private load(): MockDb {
    try {
      const raw = this.opts.storage.getItem(this.opts.storageKey);
      if (raw) {
        const db = JSON.parse(raw) as MockDb;
        if (db.version === DB_VERSION) return db;
      }
    } catch {
      // corrupt data: fall back to a fresh seed
    }
    return seedDb(this.clock.now(), this.opts.seed);
  }

  save(): void {
    if (this.saveQueued) return;
    this.saveQueued = true;
    queueMicrotask(() => {
      this.saveQueued = false;
      try {
        this.opts.storage.setItem(this.opts.storageKey, JSON.stringify(this.db));
      } catch {
        // storage full: keep running in memory
      }
    });
  }

  /** Restore the demo seed, or a brand-new install with `firstRun`. */
  reset(firstRun = false): void {
    this.engine.cancelAll();
    for (const id of this.expiryTimers.values()) this.clock.clearTimer(id);
    this.expiryTimers.clear();
    this.queue.length = 0;
    this.db = (firstRun ? seedFirstRun : seedDb)(this.clock.now(), this.opts.seed);
    this.scheduleExpiries();
    this.save();
    for (const e of ENTITY_KINDS) this.emit({ type: 'changed', entity: e });
  }

  /** Scenario state can't survive a reload: tasks it was driving are marked interrupted. */
  private recoverInterrupted(): void {
    for (const id of this.db.liveTaskIds) {
      const t = this.db.tasks.find((x) => x.id === id);
      if (t && !isTerminal(t.status)) {
        t.status = 'cancelled';
        t.endedAt = this.now();
        t.error = 'Interrupted: the app was reloaded while this task was running.';
        for (const a of this.db.approvals) {
          if (a.taskId === id && a.status === 'pending')
            Object.assign(a, { status: 'expired', decidedAt: this.now(), decidedBy: 'policy' });
        }
      }
    }
    for (const id of this.db.liveRunIds) {
      const r = this.db.workflowRuns.find((x) => x.id === id);
      if (r && !['succeeded', 'failed', 'cancelled'].includes(r.status)) {
        Object.assign(r, {
          status: 'cancelled',
          endedAt: this.now(),
          error: 'Interrupted by a reload',
        });
      }
    }
    this.db.liveTaskIds = [];
    this.db.liveRunIds = [];
  }

  /* ---------------- events ---------------- */

  subscribe(listener: (e: ClientEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(e: ClientEvent): void {
    for (const l of [...this.listeners]) l(e);
  }

  changed(...entities: EntityKind[]): void {
    for (const entity of new Set(entities)) this.emit({ type: 'changed', entity });
    this.save();
  }

  now(): string {
    return this.clock.iso();
  }

  /* ---------------- lookups ---------------- */

  task(id: string): Task {
    const t = this.db.tasks.find((x) => x.id === id);
    if (!t) throw new MockError('not_found', `Task ${id} not found`);
    return t;
  }
  approval(id: string): Approval {
    const a = this.db.approvals.find((x) => x.id === id);
    if (!a) throw new MockError('not_found', `Approval ${id} not found`);
    return a;
  }
  agent(id: string): Agent {
    const a = this.db.agents.find((x) => x.id === id);
    if (!a) throw new MockError('not_found', `Agent ${id} not found`);
    return a;
  }
  workflow(id: string): Workflow {
    const w = this.db.workflows.find((x) => x.id === id);
    if (!w) throw new MockError('not_found', `Workflow ${id} not found`);
    return w;
  }
  run(id: string): WorkflowRun {
    const r = this.db.workflowRuns.find((x) => x.id === id);
    if (!r) throw new MockError('not_found', `Workflow run ${id} not found`);
    return r;
  }
  workspace(id: string) {
    const w = this.db.workspaces.find((x) => x.id === id);
    if (!w) throw new MockError('not_found', `Workspace ${id} not found`);
    return w;
  }

  /* ---------------- derived views ---------------- */

  deriveAgent(a: Agent): Agent {
    const tasks = this.db.tasks.filter((t) => t.agentId === a.id);
    const active = tasks.find((t) => !isTerminal(t.status));
    const latest = [...tasks].sort((x, y) =>
      (y.endedAt ?? y.createdAt).localeCompare(x.endedAt ?? x.createdAt),
    )[0];
    let status: Agent['status'] = 'idle';
    if (active) {
      status =
        active.status === 'running'
          ? 'running'
          : active.status === 'queued'
            ? 'queued'
            : 'needs_approval';
    } else if (latest?.status === 'failed') status = 'failed';
    const activity =
      active?.step ??
      (latest && latest.createdAt > a.updatedAt ? (latest.step ?? latest.title) : a.activity);
    return { ...a, status, activity };
  }

  deriveIntegration(i: Integration): Integration {
    return {
      ...i,
      usedByAgentIds: this.db.agents
        .filter((a) => a.integrationIds.includes(i.id))
        .map((a) => a.id),
    };
  }

  entitlements(): Entitlements {
    const { plan, cohort } = this.db.entitlements;
    return {
      plan,
      cohort,
      limits: limitsFor(plan),
      usage: {
        agents: this.db.agents.length,
        workspaces: this.db.workspaces.length,
        activeSchedules: this.db.workflows.filter((w) => w.enabled && w.trigger.type === 'schedule')
          .length,
        parallelSessions: this.db.tasks.filter((t) => t.status === 'running').length,
      },
      validUntil: new Date(this.clock.now() + 14 * DAY).toISOString(),
    };
  }

  metrics(range: MetricsRange): Metrics {
    const days = range === 'today' ? 1 : range === '7d' ? 7 : 30;
    const perDay = this.db.history.slice(-days).map((d) => ({ ...d, usage: { ...d.usage } }));
    const seededAt = this.db.history.at(-1)?.day ?? '';
    // live tasks finished after the seed are added to their day
    for (const t of this.db.tasks) {
      if (
        !t.endedAt ||
        t.createdAt.slice(0, 10) < seededAt ||
        Number(t.id.slice(2)) <= this.db.seedTaskMax
      )
        continue;
      const day = perDay.find((d) => d.day === t.endedAt!.slice(0, 10)) ?? perDay.at(-1);
      if (!day) continue;
      if (t.status === 'completed') day.completed += 1;
      if (t.status === 'failed') day.failed += 1;
      if (t.usage) {
        day.usage.inputTokens += t.usage.inputTokens;
        day.usage.outputTokens += t.usage.outputTokens;
        day.usage.costUsdEstimate =
          Math.round((day.usage.costUsdEstimate + t.usage.costUsdEstimate) * 100) / 100;
      }
    }
    const completed = perDay.reduce((s, d) => s + d.completed, 0);
    const failed = perDay.reduce((s, d) => s + d.failed, 0);
    const waiting =
      this.db.approvals.filter((a) => a.status === 'pending').length +
      this.db.tasks.filter((t) => t.status === 'needs_input').length;
    const scale = range === 'today' ? 1 / 7 : range === '7d' ? 1 : 30 / 7;
    const ids = new Set(this.db.agents.map((a) => a.id));
    const byAgent = this.db.agents.map((a) => {
      const h = this.db.agentHistory[a.id];
      const live = this.db.tasks.filter(
        (t) => t.agentId === a.id && Number(t.id.slice(2)) > this.db.seedTaskMax && t.endedAt,
      ).length;
      return {
        agentId: a.id,
        tasks: Math.round((h?.tasks ?? 0) * scale) + live,
        successRate: h?.successRate ?? 1,
      };
    });
    return {
      range,
      kpis: { completed, failed, waiting, total: completed + failed + waiting },
      perDay,
      byAgent,
      scheduledByAgent: this.db.scheduledByAgent.filter((s) => ids.has(s.agentId)),
      heatmap: this.db.heatmap.map((r) => [...r]),
    };
  }

  /* ---------------- tasks & events ---------------- */

  newTask(input: {
    agentId: string;
    workspaceId: string;
    prompt: string;
    title?: string;
    trigger?: Task['trigger'];
    triggerLabel?: string | null;
    workflowRunId?: string | null;
    priority?: number;
  }): Task {
    this.agent(input.agentId);
    this.workspace(input.workspaceId);
    const id = nextId(this.db, 'task', 'T-');
    const title =
      input.title ?? (input.prompt.length > 60 ? `${input.prompt.slice(0, 57)}…` : input.prompt);
    const task: Task = {
      id,
      title,
      prompt: input.prompt,
      agentId: input.agentId,
      workspaceId: input.workspaceId,
      trigger: input.trigger ?? 'manual',
      triggerLabel: input.triggerLabel ?? null,
      workflowRunId: input.workflowRunId ?? null,
      status: 'queued',
      priority: input.priority ?? 2,
      createdAt: this.now(),
      startedAt: null,
      endedAt: null,
      sessionId: `mock-${id}`,
      usage: null,
      result: null,
      error: null,
      changedFiles: [],
      step: 'Queued',
    };
    this.db.tasks.unshift(task);
    this.db.events[id] = [];
    this.changed('tasks', 'agents', 'metrics');
    return task;
  }

  /** Append a normalized event and apply its effect on the task. */
  event(taskId: string, e: NewEvent): TaskEvent {
    const t = this.task(taskId);
    const list = (this.db.events[taskId] ??= []);
    const ev = { ...e, taskId, seq: list.length + 1, at: this.now() } as TaskEvent;
    list.push(ev);
    switch (ev.type) {
      case 'status':
        t.status = ev.status;
        if (ev.status === 'running' && !t.startedAt) t.startedAt = ev.at;
        if (isTerminal(ev.status)) t.endedAt = ev.at;
        break;
      case 'file.changed': {
        const existing = t.changedFiles.find((f) => f.path === ev.path);
        if (existing) {
          existing.additions += ev.additions;
          existing.deletions += ev.deletions;
          existing.change = ev.change;
          if (ev.diff)
            existing.diff = existing.diff
              ? `${existing.diff}
${ev.diff}`
              : ev.diff;
        } else {
          t.changedFiles.push({
            path: ev.path,
            change: ev.change,
            additions: ev.additions,
            deletions: ev.deletions,
            ...(ev.diff ? { diff: ev.diff } : {}),
          });
        }
        break;
      }
      case 'usage': {
        const u = t.usage ?? { inputTokens: 0, outputTokens: 0, costUsdEstimate: 0 };
        t.usage = {
          inputTokens: u.inputTokens + ev.usage.inputTokens,
          outputTokens: u.outputTokens + ev.usage.outputTokens,
          costUsdEstimate: Math.round((u.costUsdEstimate + ev.usage.costUsdEstimate) * 100) / 100,
        };
        break;
      }
      case 'result':
        t.result = ev.summary;
        break;
      case 'error':
        t.error = ev.message;
        break;
      default:
        break;
    }
    this.emit({ type: 'task.event', event: ev });
    if (ev.type === 'message.delta') this.save();
    else this.changed('tasks', ...(ev.type === 'status' ? (['agents', 'metrics'] as const) : []));
    if (ev.type === 'status' && isTerminal(ev.status)) this.onTaskEnded(t);
    return ev;
  }

  setStep(taskId: string, step: string): void {
    this.task(taskId).step = step;
    this.changed('tasks', 'agents');
  }

  setStatus(taskId: string, status: TaskStatus): void {
    if (this.task(taskId).status !== status) this.event(taskId, { type: 'status', status });
  }

  failTask(taskId: string, message: string, code: string): void {
    const t = this.db.tasks.find((x) => x.id === taskId);
    if (!t || isTerminal(t.status)) return;
    this.event(taskId, { type: 'error', message, code });
    this.event(taskId, { type: 'status', status: 'failed' });
  }

  /** Run a scenario for a task now, or queue it until a session slot is free. */
  startTask(taskId: string, scenario: () => ScenarioGen, scenarioId: string): void {
    this.db.taskScenario[taskId] = scenarioId;
    const start = () => {
      this.db.liveTaskIds.push(taskId);
      this.engine.start(scenario(), { taskIds: new Set([taskId]) });
    };
    if (this.activeSessions() >= this.db.settings.limits.maxParallelSessions) {
      this.queue.push({ taskId, start });
      this.setStep(taskId, 'Waiting for a free session slot');
      return;
    }
    start();
  }

  private activeSessions(): number {
    return this.db.liveTaskIds.filter((id) => {
      const t = this.db.tasks.find((x) => x.id === id);
      return t && !isTerminal(t.status) && t.status !== 'queued';
    }).length;
  }

  private onTaskEnded(t: Task): void {
    this.db.liveTaskIds = this.db.liveTaskIds.filter((id) => id !== t.id);
    if (t.status === 'completed')
      this.notify(
        'task_completed',
        `${t.title} is done`,
        this.agentName(t.agentId),
        `/tasks/${t.id}`,
      );
    if (t.status === 'failed')
      this.notify('task_failed', `${t.title} failed`, t.error ?? '', `/tasks/${t.id}`);
    // a slot may be free now
    queueMicrotask(() => this.pumpQueue());
  }

  private pumpQueue(): void {
    while (
      this.queue.length &&
      this.activeSessions() < this.db.settings.limits.maxParallelSessions
    ) {
      const next = this.queue.shift()!;
      const t = this.db.tasks.find((x) => x.id === next.taskId);
      if (t && t.status === 'queued') next.start();
    }
  }

  agentName(id: string | null): string {
    return this.db.agents.find((a) => a.id === id)?.name ?? 'Agent';
  }

  /* ---------------- questions & approvals ---------------- */

  ask(taskId: string, text: string, options: string[]): string {
    const questionId = nextId(this.db, 'question', 'Q-');
    this.event(taskId, { type: 'question', questionId, text, options });
    this.setStatus(taskId, 'needs_input');
    this.notify(
      'question',
      `${this.agentName(this.task(taskId).agentId)} has a question`,
      text,
      `/tasks/${taskId}`,
    );
    return questionId;
  }

  requestApproval(spec: {
    taskId: string | null;
    workflowRunId?: string | null;
    workspaceId: string;
    agentId: string | null;
    kind: Approval['kind'];
    title: string;
    reason: string;
    policyReason: string;
    risk: Approval['risk'];
    files?: FileChange[];
    command?: string | null;
  }): Approval {
    const hours = this.db.settings.security.approvalTimeoutHours;
    const a: Approval = {
      id: nextId(this.db, 'approval', 'A-'),
      taskId: spec.taskId,
      workflowRunId: spec.workflowRunId ?? null,
      agentId: spec.agentId,
      workspaceId: spec.workspaceId,
      kind: spec.kind,
      title: spec.title,
      reason: spec.reason,
      policyReason: spec.policyReason,
      risk: spec.risk,
      status: 'pending',
      createdAt: this.now(),
      expiresAt: new Date(this.clock.now() + hours * HOUR).toISOString(),
      decidedAt: null,
      decidedBy: null,
      note: null,
      files: spec.files ?? [],
      command: spec.command ?? null,
    };
    this.db.approvals.unshift(a);
    this.scheduleExpiry(a);
    this.addAudit({
      agentId: a.agentId,
      taskId: a.taskId,
      action: a.title,
      decision: 'pending',
      by: 'policy',
    });
    if (spec.taskId) {
      this.event(spec.taskId, { type: 'permission.request', approvalId: a.id });
      this.setStatus(spec.taskId, 'needs_approval');
    }
    this.notify(
      'approval',
      `${spec.agentId ? this.agentName(spec.agentId) : 'Workflow'}: ${a.title}`,
      a.reason,
      `/inbox/${a.id}`,
    );
    this.changed('approvals', 'metrics');
    return a;
  }

  private scheduleExpiries(): void {
    for (const a of this.db.approvals) if (a.status === 'pending') this.scheduleExpiry(a);
  }

  private scheduleExpiry(a: Approval): void {
    const ms = Date.parse(a.expiresAt) - this.clock.now();
    const id = this.clock.setTimer(Math.max(0, ms), () => {
      this.expiryTimers.delete(a.id);
      const cur = this.db.approvals.find((x) => x.id === a.id);
      if (cur?.status === 'pending')
        this.decide(a.id, { decision: 'deny', note: 'No answer in time' }, 'timeout');
    });
    this.expiryTimers.set(a.id, id);
  }

  decide(
    approvalId: string,
    d: ApprovalDecision,
    by: 'user' | 'timeout' | 'policy' = 'user',
  ): Approval {
    const a = this.approval(approvalId);
    if (a.status !== 'pending')
      throw new MockError('conflict', `Approval ${approvalId} is already ${a.status}`);
    const timer = this.expiryTimers.get(approvalId);
    if (timer !== undefined) this.clock.clearTimer(timer);
    this.expiryTimers.delete(approvalId);
    const approved = d.decision !== 'deny';
    Object.assign(a, {
      status: by === 'timeout' ? 'expired' : approved ? 'approved' : 'denied',
      decidedAt: this.now(),
      decidedBy: by,
      note: d.note ?? null,
    });
    if (d.decision === 'always_allow') {
      this.db.rules.unshift({
        id: nextId(this.db, 'rule', 'R-'),
        agentId: a.agentId,
        workspaceId: a.workspaceId,
        kind: a.kind,
        pattern: rulePatternFor(a),
        createdAt: this.now(),
        sourceApprovalId: a.id,
      });
    }
    this.addAudit({
      agentId: a.agentId,
      taskId: a.taskId,
      action: a.title,
      decision: approved ? 'approved' : 'denied',
      by: by === 'timeout' ? 'timeout' : by,
    });
    this.changed('approvals', 'rules', 'metrics');
    const result: DecisionResult = {
      decision: by === 'timeout' ? 'timeout' : d.decision,
      note: d.note,
    };
    if (!this.engine.decide(approvalId, result) && a.taskId && this.resumeScenario) {
      // seeded approval with no live scenario behind it: continue with a short follow-up
      const t = this.task(a.taskId);
      if (!isTerminal(t.status)) {
        const taskId = a.taskId;
        this.db.liveTaskIds.push(taskId);
        this.engine.start(this.resumeScenario(taskId, result), { taskIds: new Set([taskId]) });
      }
    }
    return a;
  }

  /* ---------------- cancel / stop ---------------- */

  cancelTask(taskId: string, reason = 'Cancelled by you'): Task {
    const t = this.task(taskId);
    if (isTerminal(t.status)) return t;
    this.engine.cancel({ taskId });
    if (t.workflowRunId) {
      const r = this.db.workflowRuns.find((x) => x.id === t.workflowRunId);
      if (r && !['succeeded', 'failed', 'cancelled'].includes(r.status)) {
        this.engine.cancel({ runId: r.id });
        this.patchRun(r.id, { status: 'cancelled', endedAt: this.now(), error: reason });
      }
    }
    for (const a of this.db.approvals) {
      if (a.taskId === taskId && a.status === 'pending') {
        const timer = this.expiryTimers.get(a.id);
        if (timer !== undefined) this.clock.clearTimer(timer);
        Object.assign(a, {
          status: 'denied',
          decidedAt: this.now(),
          decidedBy: 'policy',
          note: reason,
        });
      }
    }
    const idx = this.queue.findIndex((q) => q.taskId === taskId);
    if (idx >= 0) this.queue.splice(idx, 1);
    this.event(taskId, { type: 'status', status: 'cancelled' });
    this.changed('approvals', 'workflowRuns');
    return t;
  }

  /* ---------------- workflow runs ---------------- */

  patchRun(runId: string, patch: Partial<WorkflowRun>): void {
    const r = this.run(runId);
    Object.assign(r, patch);
    if (patch.status && ['succeeded', 'failed', 'cancelled'].includes(patch.status)) {
      this.db.liveRunIds = this.db.liveRunIds.filter((id) => id !== runId);
    }
    this.changed('workflowRuns', 'workflows');
  }

  patchNode(runId: string, nodeId: string, patch: Partial<WorkflowRun['nodes'][string]>): void {
    const r = this.run(runId);
    const n = r.nodes[nodeId];
    if (!n) throw new MockError('not_found', `Node ${nodeId} not in run ${runId}`);
    Object.assign(n, patch);
    this.changed('workflowRuns');
  }

  /* ---------------- misc writers ---------------- */

  addAudit(e: Omit<AuditEntry, 'id' | 'at'>): void {
    this.db.audit.unshift({ id: nextId(this.db, 'audit', 'L-'), at: this.now(), ...e });
    this.changed('audit');
  }

  notify(kind: Notification['kind'], title: string, body: string, href: string | null): void {
    this.db.notifications.unshift({
      id: nextId(this.db, 'notification', 'N-'),
      at: this.now(),
      kind,
      title,
      body,
      read: false,
      href,
    });
    this.changed('notifications');
  }

  suggestMemory(taskId: string, content: string): void {
    const t = this.task(taskId);
    this.db.memories.unshift({
      id: nextId(this.db, 'memory', 'M-'),
      scope: 'workspace',
      workspaceId: t.workspaceId,
      agentId: null,
      content,
      pinned: false,
      status: 'suggested',
      source: { kind: 'task', taskId, agentId: t.agentId },
      createdAt: this.now(),
      updatedAt: this.now(),
    });
    this.notify('memory', `${this.agentName(t.agentId)} suggested a memory`, content, '/memory');
    this.changed('memories');
  }

  folderAccess(workspaceId: string, path: string): 'none' | 'read' | 'write' {
    const ws = this.workspace(workspaceId);
    const top = path.split(/[\\/]/)[0] ?? path;
    return ws.folders.find((f) => f.path === top)?.access ?? 'none';
  }

  /* ---------------- validated writes used by the client ---------------- */

  saveAgent(input: AgentInput): Agent {
    const parsed = AgentInput.safeParse(input);
    if (!parsed.success)
      throw new MockError(
        'invalid',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      );
    const v = parsed.data;
    const now = this.now();
    let a = v.id ? this.db.agents.find((x) => x.id === v.id) : undefined;
    if (v.id && !a) throw new MockError('not_found', `Agent ${v.id} not found`);
    if (a) {
      Object.assign(a, { ...v, id: a.id, updatedAt: now });
    } else {
      a = {
        ...v,
        id: this.uniqueId(
          slug(v.name) || 'agent',
          this.db.agents.map((x) => x.id),
        ),
        status: 'idle',
        activity: 'New agent',
        stats: { runs: 0, successRate: 1, approvals: 0, avgDurationMs: 0 },
        createdAt: now,
        updatedAt: now,
      };
      this.db.agents.push(a);
    }
    for (const ws of this.db.workspaces) {
      const has = ws.agentIds.includes(a.id);
      if (a.workspaceIds.includes(ws.id) && !has) ws.agentIds.push(a.id);
      if (!a.workspaceIds.includes(ws.id) && has)
        ws.agentIds = ws.agentIds.filter((id) => id !== a.id);
    }
    this.changed('agents', 'workspaces', 'integrations', 'entitlements');
    return a;
  }

  saveWorkflow(input: WorkflowInput): Workflow {
    const parsed = WorkflowInput.safeParse(input);
    if (!parsed.success)
      throw new MockError(
        'invalid',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      );
    const v = parsed.data;
    const ids = new Set(v.nodes.map((n) => n.id));
    for (const [from, to] of v.edges) {
      if (!ids.has(from) || !ids.has(to))
        throw new MockError('invalid', `Edge ${from} → ${to} points to a missing node`);
    }
    if (
      hasCycle(
        v.nodes.map((n) => n.id),
        v.edges,
      )
    )
      throw new MockError('invalid', 'The workflow graph has a cycle');
    const now = this.now();
    let w = v.id ? this.db.workflows.find((x) => x.id === v.id) : undefined;
    if (v.id && !w) throw new MockError('not_found', `Workflow ${v.id} not found`);
    if (w) {
      Object.assign(w, { ...v, id: w.id, version: w.version + 1, updatedAt: now });
    } else {
      w = {
        ...v,
        id: this.uniqueId(
          slug(v.name) || 'workflow',
          this.db.workflows.map((x) => x.id),
        ),
        version: 1,
        lastRunAt: null,
        nextRunAt: null,
        updatedAt: now,
      };
      this.db.workflows.push(w);
    }
    this.changed('workflows', 'entitlements');
    return w;
  }

  saveSettings(patch: SettingsPatch): Settings {
    const merged = {
      ...this.db.settings,
      ...Object.fromEntries(
        Object.entries(patch).map(([k, v]) => [
          k,
          { ...(this.db.settings as Record<string, object>)[k], ...(v as object) },
        ]),
      ),
    };
    const parsed = Settings.safeParse(merged);
    if (!parsed.success)
      throw new MockError(
        'invalid',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      );
    this.db.settings = parsed.data;
    this.changed('settings');
    return this.db.settings;
  }

  uniqueId(base: string, taken: string[]): string {
    let id = base;
    for (let i = 2; taken.includes(id); i++) id = `${base}-${i}`;
    return id;
  }
}

export const ENTITY_KINDS: EntityKind[] = [
  'workspaces',
  'agents',
  'tasks',
  'approvals',
  'rules',
  'workflows',
  'workflowRuns',
  'memories',
  'integrations',
  'templates',
  'settings',
  'entitlements',
  'runtime',
  'metrics',
  'audit',
  'notifications',
];

export function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function hasCycle(nodes: string[], edges: [string, string][]): boolean {
  const out = new Map(nodes.map((n) => [n, [] as string[]]));
  for (const [a, b] of edges) out.get(a)?.push(b);
  const state = new Map<string, 1 | 2>();
  const visit = (n: string): boolean => {
    if (state.get(n) === 1) return true;
    if (state.get(n) === 2) return false;
    state.set(n, 1);
    for (const m of out.get(n) ?? []) if (visit(m)) return true;
    state.set(n, 2);
    return false;
  };
  return nodes.some((n) => visit(n));
}

/** Topological levels: nodes in the same level can run in parallel. */
export function levels(nodes: string[], edges: [string, string][]): string[][] {
  const indeg = new Map(nodes.map((n) => [n, 0]));
  for (const [, b] of edges) indeg.set(b, (indeg.get(b) ?? 0) + 1);
  const result: string[][] = [];
  let current = nodes.filter((n) => indeg.get(n) === 0);
  const seen = new Set<string>();
  while (current.length) {
    result.push(current);
    current.forEach((n) => seen.add(n));
    const next: string[] = [];
    for (const n of current) {
      for (const [a, b] of edges) {
        if (a !== n) continue;
        indeg.set(b, (indeg.get(b) ?? 1) - 1);
        if (indeg.get(b) === 0 && !seen.has(b)) next.push(b);
      }
    }
    current = next;
  }
  return result;
}
