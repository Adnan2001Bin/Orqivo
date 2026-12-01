// MockClient: OrqivoClient backed by the in-memory mock backend, with simulated latency and
// localStorage persistence. MockControls is the dev-only side door (scenarios, speed, plan…).
import {
  AddWorkspaceInput,
  AgentTestInput,
  apiKeyProblem,
  DEFAULT_ASK_BEFORE,
  InstallTemplateInput,
  isProtectedPath,
  maskApiKey,
  MemoryInput,
  TERMINAL_TASK_STATUSES,
  type Agent,
  type AgentInput,
  type Approval,
  type ApprovalDecision,
  type ApprovalStatus,
  type ClientEvent,
  type CreateTaskInput,
  type FolderAccess,
  type Integration,
  type Memory,
  type MemoryFilter,
  type MetricsRange,
  type OrqivoClient,
  type PlanId,
  type RuntimeStatus,
  type Settings,
  type SettingsPatch,
  type SystemCheck,
  type SystemCheckItem,
  type Task,
  type TaskFilter,
  type Workflow,
  type WorkflowInput,
  type WorkflowRun,
  type Workspace,
} from '@orqivo/shared';
import { Backend, MockError, slug } from './backend';
import { VirtualClock } from './clock';
import { nextId } from './db';
import { folderName, listFolder, scanFolder } from './folders';
import { createRng } from './rng';
import {
  SCENARIOS,
  TASK_BODIES,
  genericTask,
  inject,
  resumeAfterDecision,
  runS7,
  startS1,
  startS2,
  startS3,
  startS4,
  startS6,
  startWorkflowRun,
  type ScenarioInfo,
} from './scenarios';
import { browserStorage, type StorageLike } from './storage';
import { testRun } from './test-run';

export type Speed = '1x' | '5x' | 'instant';

export interface MockClientOptions {
  /** Seed for generated history, latency and scenario details. */
  seed?: number;
  speed?: Speed;
  /** Simulated latency in ms: a fixed number or [min, max]. 0 in tests. */
  latency?: number | [number, number];
  storage?: StorageLike;
  storageKey?: string;
  /** Provide a clock to control time yourself (tests); otherwise one runs in real time. */
  clock?: VirtualClock;
}

export interface MockControls {
  readonly scenarios: ScenarioInfo[];
  runScenario(id: string): { taskId?: string; runId?: string };
  speed(): Speed;
  setSpeed(speed: Speed): void;
  inject(kind: 'approval' | 'failure' | 'question'): { taskId: string };
  setRuntimeState(state: RuntimeStatus['state']): void;
  setPlan(plan: PlanId): void;
  /** Jump the virtual clock to the next scheduled thing (schedules, timeouts). */
  skipAhead(): boolean;
  /** Restore the seed data. */
  reset(): void;
  /** Start over as a brand-new install (no account, key, agents, workspaces or tasks). */
  firstRun(): void;
  readonly clock: VirtualClock;
}

export const DEFAULT_STORAGE_KEY = 'orqivo.mock.v1';

const terminal = (t: Task) => TERMINAL_TASK_STATUSES.includes(t.status);

export class MockClient implements OrqivoClient {
  readonly backend: Backend;
  readonly controls: MockControls;
  private readonly latency: [number, number];
  private currentSpeed: Speed;
  private testSeq = 0;

  constructor(opts: MockClientOptions = {}) {
    const seed = opts.seed ?? 1;
    const ownClock = !opts.clock;
    const clock = opts.clock ?? new VirtualClock(Date.now());
    const lat = opts.latency ?? [60, 180];
    this.latency = typeof lat === 'number' ? [lat, lat] : lat;
    this.backend = new Backend({
      clock,
      rng: createRng(seed),
      seed,
      storage: opts.storage ?? browserStorage(),
      storageKey: opts.storageKey ?? DEFAULT_STORAGE_KEY,
    });
    this.backend.resumeScenario = (taskId, result) =>
      resumeAfterDecision(this.backend, taskId, result);
    this.currentSpeed = opts.speed ?? '1x';
    this.applySpeed();
    if (ownClock) clock.start(clock.getSpeed());
    this.controls = this.createControls();
  }

  /* ---------------- plumbing ---------------- */

  private get db() {
    return this.backend.db;
  }

  /** Run `fn` now (so effects are ordered), resolve with a copy after the simulated latency. */
  private respond<T>(fn: () => T): Promise<T> {
    let value: T;
    try {
      value = structuredClone(fn());
    } catch (err) {
      return Promise.reject(err);
    }
    const [min, max] = this.latency;
    const ms = min === max ? min : min + Math.floor(this.backend.rng.next() * (max - min + 1));
    if (ms <= 0) return Promise.resolve(value);
    return new Promise((resolve) => globalThis.setTimeout(() => resolve(value), ms));
  }

  private applySpeed(): void {
    const s = this.currentSpeed;
    this.backend.engine.waitScale = s === 'instant' ? 0 : 1;
    this.backend.clock.setSpeed(s === '5x' ? 5 : 1);
  }

  private createControls(): MockControls {
    const b = this.backend;
    return {
      scenarios: SCENARIOS,
      clock: b.clock,
      runScenario: (id) => {
        switch (id) {
          case 's1':
            return { taskId: startS1(b).id };
          case 's2':
            return { taskId: startS2(b).id };
          case 's3':
            return { taskId: startS3(b).id };
          case 's4':
            return { taskId: startS4(b).id };
          case 's5':
            return { runId: startWorkflowRun(b, 'blog-pipeline').id };
          case 's6':
            return { taskId: startS6(b).id };
          case 's7':
            runS7(b);
            return {};
          default:
            throw new MockError('not_found', `Unknown scenario ${id}`);
        }
      },
      speed: () => this.currentSpeed,
      setSpeed: (s) => {
        this.currentSpeed = s;
        this.applySpeed();
      },
      inject: (kind) => ({ taskId: inject(b, kind).id }),
      setRuntimeState: (state) => {
        const messages: Partial<Record<RuntimeStatus['state'], string>> = {
          not_signed_in: 'Claude Code is installed but not signed in.',
          not_found: 'Claude Code was not found on this computer.',
          error: 'The self-test failed.',
        };
        b.db.runtime = {
          ...b.db.runtime,
          state,
          checkedAt: b.now(),
          message: messages[state] ?? null,
        };
        b.changed('runtime');
      },
      setPlan: (plan) => {
        b.db.entitlements.plan = plan;
        b.changed('entitlements');
      },
      skipAhead: () => b.clock.skipToNext(),
      reset: () => b.reset(),
      firstRun: () => b.reset(true),
    };
  }

  /* ---------------- queries ---------------- */

  listWorkspaces() {
    return this.respond(() => this.db.workspaces);
  }
  getWorkspace(id: string) {
    return this.respond(() => this.backend.workspace(id));
  }
  listAgents() {
    return this.respond(() => this.db.agents.map((a) => this.backend.deriveAgent(a)));
  }
  getAgent(id: string) {
    return this.respond(() => this.backend.deriveAgent(this.backend.agent(id)));
  }
  listTasks(filter: TaskFilter = {}) {
    return this.respond(() =>
      this.db.tasks
        .filter(
          (t) =>
            (!filter.status || filter.status.includes(t.status)) &&
            (!filter.agentId || t.agentId === filter.agentId) &&
            (!filter.workspaceId || t.workspaceId === filter.workspaceId),
        )
        .sort(
          (a, b) =>
            b.createdAt.localeCompare(a.createdAt) ||
            b.id.localeCompare(a.id, undefined, { numeric: true }),
        ),
    );
  }
  getTask(id: string) {
    return this.respond(() => this.backend.task(id));
  }
  listTaskEvents(taskId: string, afterSeq = 0) {
    return this.respond(() => {
      this.backend.task(taskId);
      return (this.db.events[taskId] ?? []).filter((e) => e.seq > afterSeq);
    });
  }
  listApprovals(filter: { status?: ApprovalStatus } = {}) {
    return this.respond(() =>
      this.db.approvals
        .filter((a) => !filter.status || a.status === filter.status)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }
  getApproval(id: string) {
    return this.respond(() => this.backend.approval(id));
  }
  listRules() {
    return this.respond(() => this.db.rules);
  }
  listWorkflows() {
    return this.respond(() => this.db.workflows);
  }
  getWorkflow(id: string) {
    return this.respond(() => this.backend.workflow(id));
  }
  listWorkflowRuns(workflowId?: string) {
    return this.respond(() =>
      this.db.workflowRuns
        .filter((r) => !workflowId || r.workflowId === workflowId)
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
    );
  }
  getWorkflowRun(id: string) {
    return this.respond(() => this.backend.run(id));
  }
  listMemories(filter: MemoryFilter = {}) {
    return this.respond(() =>
      this.db.memories.filter(
        (m) =>
          (!filter.scope || m.scope === filter.scope) &&
          (!filter.workspaceId || m.workspaceId === filter.workspaceId) &&
          (!filter.agentId || m.agentId === filter.agentId) &&
          (!filter.status || m.status === filter.status),
      ),
    );
  }
  listIntegrations() {
    return this.respond(() => this.db.integrations.map((i) => this.backend.deriveIntegration(i)));
  }
  listTemplates() {
    return this.respond(() => this.db.templates);
  }
  getSettings() {
    return this.respond(() => this.db.settings);
  }
  getEntitlements() {
    return this.respond(() => this.backend.entitlements());
  }
  getRuntimeStatus() {
    return this.respond(() => this.db.runtime);
  }
  getMetrics(range: MetricsRange) {
    return this.respond(() => this.backend.metrics(range));
  }
  listAuditLog() {
    return this.respond(() => this.db.audit);
  }
  listNotifications() {
    return this.respond(() => this.db.notifications);
  }
  browseFolders(path?: string) {
    return this.respond(() => {
      const listing = listFolder(path);
      if (!listing) throw new MockError('not_found', `Folder ${path} not found`);
      return listing;
    });
  }

  /* ---------------- commands ---------------- */

  createTask(input: CreateTaskInput): Promise<Task> {
    return this.respond(() => {
      if (!input.prompt.trim()) throw new MockError('invalid', 'The task needs a prompt');
      const t = this.backend.newTask(input);
      this.backend.startTask(t.id, () => genericTask(this.backend, t), 'generic');
      return t;
    });
  }

  sendMessage(taskId: string, text: string): Promise<void> {
    return this.respond(() => {
      const b = this.backend;
      const t = b.task(taskId);
      b.event(taskId, { type: 'message.user', text });
      // a finished session continues; a live scenario just records the message
      if (!b.engine.isLive(taskId) && (terminal(t) || t.status === 'queued')) {
        b.db.liveTaskIds.push(taskId);
        b.engine.start(genericTask(b, t, { followUp: text }), { taskIds: new Set([taskId]) });
      }
    });
  }

  answerQuestion(taskId: string, questionId: string, answer: string): Promise<void> {
    return this.respond(() => {
      const b = this.backend;
      b.task(taskId);
      if (!b.engine.answer(questionId, answer)) {
        throw new MockError('conflict', `No open question ${questionId} on ${taskId}`);
      }
    });
  }

  decideApproval(approvalId: string, decision: ApprovalDecision): Promise<Approval> {
    return this.respond(() => this.backend.decide(approvalId, decision));
  }

  cancelTask(taskId: string): Promise<Task> {
    return this.respond(() => this.backend.cancelTask(taskId));
  }

  retryTask(taskId: string): Promise<Task> {
    return this.respond(() => {
      const b = this.backend;
      const old = b.task(taskId);
      const t = b.newTask({
        agentId: old.agentId,
        workspaceId: old.workspaceId,
        prompt: old.prompt,
        title: old.title,
        priority: old.priority,
      });
      const scenarioId = b.db.taskScenario[taskId] ?? 'generic';
      const body = TASK_BODIES[scenarioId] ?? TASK_BODIES.generic!;
      b.startTask(t.id, () => body(b, t), scenarioId);
      return t;
    });
  }

  stopAll(): Promise<{ cancelledTaskIds: string[] }> {
    return this.respond(() => {
      const b = this.backend;
      const ids = this.db.tasks.filter((t) => !terminal(t)).map((t) => t.id);
      for (const id of ids) b.cancelTask(id, 'Stopped by Stop all');
      for (const r of this.db.workflowRuns) {
        if (['succeeded', 'failed', 'cancelled'].includes(r.status)) continue;
        b.engine.cancel({ runId: r.id });
        b.patchRun(r.id, { status: 'cancelled', endedAt: b.now(), error: 'Stopped by Stop all' });
        for (const a of this.db.approvals) {
          if (a.workflowRunId === r.id && a.status === 'pending')
            Object.assign(a, {
              status: 'denied',
              decidedAt: b.now(),
              decidedBy: 'policy',
              note: 'Stopped by Stop all',
            });
        }
      }
      if (this.db.settings.security.stopAllPausesSchedules) {
        for (const w of this.db.workflows) if (w.trigger.type === 'schedule') w.enabled = false;
      }
      b.addAudit({
        agentId: null,
        taskId: null,
        action: `Stop all: ${ids.length} task(s) stopped`,
        decision: 'stopped',
        by: 'user',
      });
      b.notify(
        'task_failed',
        'All agents stopped',
        `${ids.length} task(s) cancelled${this.db.settings.security.stopAllPausesSchedules ? ', schedules paused' : ''}.`,
        null,
      );
      b.changed('tasks', 'approvals', 'workflows', 'workflowRuns', 'agents', 'entitlements');
      return { cancelledTaskIds: ids };
    });
  }

  revertChanges(taskId: string, path?: string): Promise<Task> {
    return this.respond(() => {
      const b = this.backend;
      const t = b.task(taskId);
      const reverted = t.changedFiles.filter((f) => !path || f.path === path);
      if (path && reverted.length === 0)
        throw new MockError('not_found', `${path} was not changed by ${taskId}`);
      t.changedFiles = t.changedFiles.filter((f) => path && f.path !== path);
      for (const f of reverted)
        b.addAudit({
          agentId: t.agentId,
          taskId,
          action: `Reverted ${f.path}`,
          decision: 'allowed',
          by: 'user',
        });
      b.changed('tasks');
      return t;
    });
  }

  saveAgent(input: AgentInput): Promise<Agent> {
    return this.respond(() => this.backend.deriveAgent(this.backend.saveAgent(input)));
  }

  deleteAgent(id: string): Promise<void> {
    return this.respond(() => {
      const b = this.backend;
      b.agent(id);
      for (const t of this.db.tasks)
        if (t.agentId === id && !terminal(t)) b.cancelTask(t.id, 'Agent deleted');
      this.db.agents = this.db.agents.filter((a) => a.id !== id);
      for (const ws of this.db.workspaces) ws.agentIds = ws.agentIds.filter((x) => x !== id);
      b.changed('agents', 'workspaces', 'integrations', 'entitlements');
    });
  }

  testAgent(input: AgentTestInput): Promise<{ testId: string }> {
    return this.respond(() => {
      const b = this.backend;
      const parsed = AgentTestInput.safeParse(input);
      if (!parsed.success)
        throw new MockError(
          'invalid',
          parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        );
      const ws = b.workspace(parsed.data.workspaceId);
      const testId = `test-${++this.testSeq}`;
      // start after the response, so the panel subscribes to this id before events arrive
      globalThis.setTimeout(() => b.engine.start(testRun(b, testId, parsed.data, ws)), 0);
      return { testId };
    });
  }

  setFolderAccess(workspaceId: string, path: string, access: FolderAccess) {
    return this.respond(() => {
      const b = this.backend;
      const ws = b.workspace(workspaceId);
      if (access !== 'none' && isProtectedPath(path, this.db.settings.security.protectedPaths)) {
        b.addAudit({
          agentId: null,
          taskId: null,
          action: `Folder access: ${ws.name}/${path} → ${access} (protected path)`,
          decision: 'denied',
          by: 'policy',
        });
        throw new MockError('forbidden', `${path} is a protected path and can't be granted`);
      }
      const f = ws.folders.find((x) => x.path === path);
      if (f) f.access = access;
      else ws.folders.push({ path, access });
      ws.updatedAt = b.now();
      b.addAudit({
        agentId: null,
        taskId: null,
        action: `Folder access: ${ws.name}/${path} → ${access}`,
        decision: 'allowed',
        by: 'user',
      });
      b.changed('workspaces');
      return ws;
    });
  }

  saveMemory(input: MemoryInput): Promise<Memory> {
    return this.respond(() => {
      const b = this.backend;
      const parsed = MemoryInput.safeParse(input);
      if (!parsed.success)
        throw new MockError('invalid', parsed.error.issues.map((i) => i.message).join('; '));
      const v = parsed.data;
      if (v.scope === 'workspace' && !v.workspaceId)
        throw new MockError('invalid', 'Workspace memory needs a workspace');
      if (v.scope === 'agent' && !v.agentId)
        throw new MockError('invalid', 'Agent memory needs an agent');
      const now = b.now();
      const existing = v.id ? this.db.memories.find((m) => m.id === v.id) : undefined;
      if (v.id && !existing) throw new MockError('not_found', `Memory ${v.id} not found`);
      let m: Memory;
      if (existing) {
        Object.assign(existing, { ...v, id: existing.id, updatedAt: now });
        m = existing;
      } else {
        m = {
          ...v,
          id: nextId(this.db, 'memory', 'M-'),
          source: { kind: 'user' },
          createdAt: now,
          updatedAt: now,
        };
        this.db.memories.unshift(m);
      }
      b.changed('memories');
      return m;
    });
  }

  deleteMemory(id: string): Promise<void> {
    return this.respond(() => {
      if (!this.db.memories.some((m) => m.id === id))
        throw new MockError('not_found', `Memory ${id} not found`);
      this.db.memories = this.db.memories.filter((m) => m.id !== id);
      this.backend.changed('memories');
    });
  }

  installTemplate(
    input: InstallTemplateInput,
  ): Promise<{ agents: Agent[]; workflows: Workflow[] }> {
    return this.respond(() => {
      const b = this.backend;
      const v = InstallTemplateInput.parse(input);
      const tpl = this.db.templates.find((t) => t.id === v.templateId);
      if (!tpl) throw new MockError('not_found', `Template ${v.templateId} not found`);
      b.workspace(v.workspaceId);
      const picked = tpl.manifest.agents.filter((a) => !v.agentKeys || v.agentKeys.includes(a.key));
      const agents = picked.map((a) =>
        b.saveAgent({
          name: a.name,
          role: a.role,
          instructions: a.instructions,
          permissionLevel: v.permissionLevels?.[a.key] ?? a.permissionLevel,
          integrationIds: a.integrationIds,
          workspaceIds: [v.workspaceId],
          allowCommands: a.allowCommands,
          tags: a.tags,
          templateId: tpl.id,
          askBefore: { ...DEFAULT_ASK_BEFORE },
          memoryScopes: ['global', 'workspace', 'agent'],
        }),
      );
      const workflows = agents.length
        ? tpl.manifest.workflows.map((w) =>
            b.saveWorkflow({
              name: w.name,
              description: `Installed from ${tpl.name}`,
              enabled: w.trigger === 'manual',
              trigger:
                w.trigger === 'schedule'
                  ? {
                      type: 'schedule',
                      cron: '0 9 * * *',
                      label: 'Every day 09:00',
                      missed: 'skip',
                    }
                  : { type: 'manual' },
              inputs: {},
              workspaceId: v.workspaceId,
              nodes: [
                {
                  id: 'run',
                  type: 'agent',
                  label: w.name,
                  agentId: agents[0]!.id,
                  prompt: w.name,
                  retries: 1,
                  position: { x: 0, y: 0 },
                },
              ],
              edges: [],
            }),
          )
        : [];
      tpl.installs += 1;
      b.addAudit({
        agentId: null,
        taskId: null,
        action: `Installed template “${tpl.name}” (${agents.length} agents)`,
        decision: 'approved',
        by: 'user',
      });
      b.changed('templates');
      return { agents: agents.map((a) => b.deriveAgent(a)), workflows };
    });
  }

  connectIntegration(id: string): Promise<Integration> {
    return this.respond(() => this.setIntegration(id, 'connected'));
  }

  disconnectIntegration(id: string): Promise<Integration> {
    return this.respond(() => this.setIntegration(id, 'needs_setup'));
  }

  private setIntegration(id: string, status: 'connected' | 'needs_setup'): Integration {
    const b = this.backend;
    const i = this.db.integrations.find((x) => x.id === id);
    if (!i) throw new MockError('not_found', `Integration ${id} not found`);
    if (i.status === 'builtin') throw new MockError('invalid', `${i.name} is built in`);
    i.status = status;
    b.addAudit({
      agentId: null,
      taskId: null,
      action: `${i.name} ${status === 'connected' ? 'connected' : 'disconnected'}`,
      decision: 'allowed',
      by: 'user',
    });
    b.changed('integrations');
    return b.deriveIntegration(i);
  }

  saveWorkflow(input: WorkflowInput): Promise<Workflow> {
    return this.respond(() => this.backend.saveWorkflow(input));
  }

  runWorkflow(id: string): Promise<WorkflowRun> {
    return this.respond(() => startWorkflowRun(this.backend, id));
  }

  saveSettings(patch: SettingsPatch) {
    return this.respond(() => this.backend.saveSettings(patch));
  }

  markNotificationsRead(ids: string[]): Promise<void> {
    return this.respond(() => {
      for (const n of this.db.notifications) if (ids.includes(n.id)) n.read = true;
      this.backend.changed('notifications');
    });
  }

  addWorkspace(input: AddWorkspaceInput): Promise<Workspace> {
    return this.respond(() => {
      const b = this.backend;
      const parsed = AddWorkspaceInput.safeParse(input);
      if (!parsed.success)
        throw new MockError('invalid', parsed.error.issues.map((i) => i.message).join('; '));
      const rootPath = parsed.data.rootPath.replace(/[\\/]+$/, '');
      const same = this.db.workspaces.find(
        (w) => w.rootPath.toLowerCase() === rootPath.toLowerCase(),
      );
      if (same) return same;
      const scan = scanFolder(rootPath);
      const protectedPaths = this.db.settings.security.protectedPaths;
      const name = parsed.data.name?.trim() || folderName(rootPath);
      const ws: Workspace = {
        id: b.uniqueId(
          slug(name) || 'workspace',
          this.db.workspaces.map((w) => w.id),
        ),
        name,
        rootPath,
        instructions: '',
        // Read-only to start (nothing is granted silently); protected paths stay at None
        folders: scan.folders.map((path) => ({
          path,
          access: isProtectedPath(path, protectedPaths) ? ('none' as const) : ('read' as const),
        })),
        agentIds: [],
        fileCount: scan.fileCount,
        git: scan.git ? { branch: 'main', uncommitted: 0 } : null,
        updatedAt: b.now(),
      };
      this.db.workspaces.push(ws);
      b.addAudit({
        agentId: null,
        taskId: null,
        action: `Added workspace “${name}” (${rootPath}), folders read-only`,
        decision: 'allowed',
        by: 'user',
      });
      b.changed('workspaces');
      return ws;
    });
  }

  connectApiKey(apiKey: string): Promise<Settings['connection']> {
    return this.respond(() => {
      const b = this.backend;
      const problem = apiKeyProblem(apiKey);
      if (problem) throw new MockError('invalid', problem);
      // Simulated verify: a key containing “revoked” is refused by “Anthropic”.
      if (/revoked/i.test(apiKey))
        throw new MockError(
          'forbidden',
          'Anthropic refused this key (revoked or another account). Create a new key in the Console.',
        );
      // The key itself goes to the OS keychain (C18); the mock keeps only the masked hint.
      this.db.settings.connection = {
        mode: 'api_key',
        apiKeyHint: maskApiKey(apiKey),
        provider: null,
      };
      this.db.runtime = {
        ...this.db.runtime,
        ...(this.db.runtime.state === 'not_signed_in' ? { state: 'healthy', message: null } : {}),
        checkedAt: b.now(),
      };
      b.addAudit({
        agentId: null,
        taskId: null,
        action: `Claude API key connected (${this.db.settings.connection.apiKeyHint})`,
        decision: 'allowed',
        by: 'user',
      });
      b.changed('settings');
      b.changed('runtime');
      return this.db.settings.connection;
    });
  }

  runSystemCheck(): Promise<SystemCheck> {
    return this.respond(() => {
      const b = this.backend;
      const rt = this.db.runtime;
      const conn = this.db.settings.connection;
      const found = rt.state !== 'not_found';
      const keyOk = !!conn.apiKeyHint && rt.state !== 'not_signed_in';
      const canTest = found && keyOk;
      const testOk = canTest && rt.state !== 'error';
      const ms = 1400 + b.rng.int(0, 1200);
      const ok = (id: string, label: string, detail: string): SystemCheckItem => ({
        id,
        label,
        state: 'ok',
        detail,
        fix: null,
      });
      const items: SystemCheckItem[] = [
        found
          ? ok('runtime', 'Agent runtime', `Claude Agent SDK ${rt.version ?? ''} · bundled`.trim())
          : {
              id: 'runtime',
              label: 'Agent runtime',
              state: 'fail',
              detail: 'The agent runtime is missing or damaged.',
              fix: 'Reinstall Orqivo, then re-run the check.',
            },
        keyOk
          ? ok('connection', 'Claude connection', `API key ${conn.apiKeyHint} · verified`)
          : {
              id: 'connection',
              label: 'Claude connection',
              state: 'fail',
              detail: conn.apiKeyHint
                ? 'Anthropic no longer accepts this key.'
                : 'No API key connected yet.',
              fix: conn.apiKeyHint
                ? 'Create a new key in the Anthropic Console and paste it above.'
                : 'Paste your API key above and click Verify.',
            },
        testOk
          ? ok(
              'test',
              'Test prompt',
              `1-turn test in a temporary folder · replied in ${(ms / 1000).toFixed(1)} s`,
            )
          : {
              id: 'test',
              label: 'Test prompt',
              state: 'fail',
              detail: canTest
                ? 'The 1-turn test prompt got no reply.'
                : 'Skipped until the checks above pass.',
              fix: canTest
                ? 'Check your internet connection and your Anthropic Console credit, then re-run.'
                : null,
            },
        ok('git', 'Git', 'Git 2.47 found · checkpoint before every write, one-click revert'),
      ];
      if (testOk) {
        this.db.runtime = { ...rt, lastTestMs: ms, checkedAt: b.now() };
        b.changed('runtime');
      }
      return { items, ready: items.every((i) => i.state !== 'fail'), checkedAt: b.now() };
    });
  }

  subscribe(listener: (event: ClientEvent) => void) {
    return this.backend.subscribe(listener);
  }
}

export { MockError, slug };
