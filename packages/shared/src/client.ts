// OrqivoClient: the only way screens talk to the backend. MockClient (@orqivo/mock) implements it in
// Phase 1; the Electron preload bridge exposes exactly this interface to the real Local Core (C16).
import { z } from 'zod';
import { Workflow, WorkflowInput, WorkflowRun } from './schemas/automation';
import { Id, type FolderAccess } from './schemas/common';
import {
  InstallTemplateInput,
  Integration,
  Memory,
  MemoryFilter,
  MemoryInput,
  Template,
} from './schemas/knowledge';
import {
  Entitlements,
  Metrics,
  MetricsRange,
  RuntimeStatus,
  Settings,
  SettingsPatch,
  SystemCheck,
} from './schemas/system';
import {
  AddWorkspaceInput,
  Agent,
  AgentInput,
  AgentTestInput,
  Approval,
  ApprovalDecision,
  ApprovalStatus,
  AuditEntry,
  CreateTaskInput,
  Notification,
  Rule,
  Task,
  TaskEvent,
  TaskFilter,
  FolderListing,
  Workspace,
} from './schemas/work';

/** Things the UI caches; a `changed` event tells it which caches to refresh. */
export const EntityKind = z.enum([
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
]);
export type EntityKind = z.infer<typeof EntityKind>;

export const ClientEvent = z.discriminatedUnion('type', [
  /** A live event from a task (stream, tool call, approval request…). */
  z.object({ type: z.literal('task.event'), event: TaskEvent }),
  /** Data of this kind changed (optionally one id). Refetch it. */
  z.object({ type: z.literal('changed'), entity: EntityKind, id: Id.optional() }),
]);
export type ClientEvent = z.infer<typeof ClientEvent>;

export type Unsubscribe = () => void;

export interface OrqivoClient {
  /* ---------- queries ---------- */
  listWorkspaces(): Promise<Workspace[]>;
  getWorkspace(id: string): Promise<Workspace>;
  listAgents(): Promise<Agent[]>;
  getAgent(id: string): Promise<Agent>;
  listTasks(filter?: TaskFilter): Promise<Task[]>;
  getTask(id: string): Promise<Task>;
  /** Events of a task, in order; `afterSeq` returns only newer ones. */
  listTaskEvents(taskId: string, afterSeq?: number): Promise<TaskEvent[]>;
  listApprovals(filter?: { status?: ApprovalStatus }): Promise<Approval[]>;
  getApproval(id: string): Promise<Approval>;
  listRules(): Promise<Rule[]>;
  listWorkflows(): Promise<Workflow[]>;
  getWorkflow(id: string): Promise<Workflow>;
  listWorkflowRuns(workflowId?: string): Promise<WorkflowRun[]>;
  getWorkflowRun(id: string): Promise<WorkflowRun>;
  listMemories(filter?: MemoryFilter): Promise<Memory[]>;
  listIntegrations(): Promise<Integration[]>;
  listTemplates(): Promise<Template[]>;
  getSettings(): Promise<Settings>;
  getEntitlements(): Promise<Entitlements>;
  getRuntimeStatus(): Promise<RuntimeStatus>;
  getMetrics(range: MetricsRange): Promise<Metrics>;
  listAuditLog(): Promise<AuditEntry[]>;
  listNotifications(): Promise<Notification[]>;
  /** One level of the user's folders (onboarding / Add folder picker); home when omitted. */
  browseFolders(path?: string): Promise<FolderListing>;

  /* ---------- commands ---------- */
  createTask(input: CreateTaskInput): Promise<Task>;
  sendMessage(taskId: string, text: string): Promise<void>;
  answerQuestion(taskId: string, questionId: string, answer: string): Promise<void>;
  decideApproval(approvalId: string, decision: ApprovalDecision): Promise<Approval>;
  cancelTask(taskId: string): Promise<Task>;
  /** New run with the same agent, workspace and prompt. */
  retryTask(taskId: string): Promise<Task>;
  /** Kill switch: cancels every running/waiting task (and pauses schedules if set). */
  stopAll(): Promise<{ cancelledTaskIds: string[] }>;
  /** Revert a task's changes (one file, or all when path is omitted) to the pre-task checkpoint. */
  revertChanges(taskId: string, path?: string): Promise<Task>;
  saveAgent(input: AgentInput): Promise<Agent>;
  deleteAgent(id: string): Promise<void>;
  /**
   * Try an agent in a read-only sandbox (builder test panel). Nothing is saved and no task is
   * created: the run streams as `task.event`s whose taskId is the returned `testId`; edits,
   * commands and external sends are always blocked.
   */
  testAgent(input: AgentTestInput): Promise<{ testId: string }>;
  setFolderAccess(workspaceId: string, path: string, access: FolderAccess): Promise<Workspace>;
  saveMemory(input: MemoryInput): Promise<Memory>;
  deleteMemory(id: string): Promise<void>;
  installTemplate(input: InstallTemplateInput): Promise<{ agents: Agent[]; workflows: Workflow[] }>;
  connectIntegration(id: string): Promise<Integration>;
  disconnectIntegration(id: string): Promise<Integration>;
  saveWorkflow(input: WorkflowInput): Promise<Workflow>;
  runWorkflow(id: string): Promise<WorkflowRun>;
  saveSettings(patch: SettingsPatch): Promise<Settings>;
  markNotificationsRead(ids: string[]): Promise<void>;
  /** Add a local folder as a workspace (same root twice returns the existing one). */
  addWorkspace(input: AddWorkspaceInput): Promise<Workspace>;
  /**
   * Verify the user's Anthropic API key and keep it in the OS keychain. Only a masked hint is
   * stored in settings; the key never leaves this computer except to Anthropic.
   */
  connectApiKey(apiKey: string): Promise<Settings['connection']>;
  /** Check that agents can run (runtime, connection, a 1-turn test, git for checkpoints). */
  runSystemCheck(): Promise<SystemCheck>;

  /* ---------- live events ---------- */
  subscribe(listener: (event: ClientEvent) => void): Unsubscribe;
}

/** Response schema of every query: the contract test (and later the IPC bridge) validates with these. */
export const QUERY_SCHEMAS = {
  listWorkspaces: z.array(Workspace),
  getWorkspace: Workspace,
  listAgents: z.array(Agent),
  getAgent: Agent,
  listTasks: z.array(Task),
  getTask: Task,
  listTaskEvents: z.array(TaskEvent),
  listApprovals: z.array(Approval),
  getApproval: Approval,
  listRules: z.array(Rule),
  listWorkflows: z.array(Workflow),
  getWorkflow: Workflow,
  listWorkflowRuns: z.array(WorkflowRun),
  getWorkflowRun: WorkflowRun,
  listMemories: z.array(Memory),
  listIntegrations: z.array(Integration),
  listTemplates: z.array(Template),
  getSettings: Settings,
  getEntitlements: Entitlements,
  getRuntimeStatus: RuntimeStatus,
  getMetrics: Metrics,
  listAuditLog: z.array(AuditEntry),
  listNotifications: z.array(Notification),
  browseFolders: FolderListing,
} satisfies Partial<Record<keyof OrqivoClient, z.ZodType>>;

/** Input schemas of the commands (the IPC bridge validates these in C16). */
export const COMMAND_INPUT_SCHEMAS = {
  createTask: CreateTaskInput,
  decideApproval: ApprovalDecision,
  saveAgent: AgentInput,
  testAgent: AgentTestInput,
  saveMemory: MemoryInput,
  installTemplate: InstallTemplateInput,
  saveWorkflow: WorkflowInput,
  saveSettings: SettingsPatch,
  addWorkspace: AddWorkspaceInput,
} satisfies Partial<Record<keyof OrqivoClient, z.ZodType>>;
