// Workspaces, agents, tasks and their events, approvals, rules, audit log, notifications.
// Data model: docs/ARCHITECTURE.html §11 · runtime events: §6 · permissions: §7.
import { z } from 'zod';
import {
  FileChange,
  FileChangeKind,
  FolderAccess,
  Id,
  PermissionLevel,
  Risk,
  Timestamp,
  Usage,
} from './common';
import { MemoryScope } from './knowledge';

/* ---------- Workspaces ---------- */

export const WorkspaceFolder = z.object({
  /** Path relative to the workspace root (`src`, `tests`, `.` for the root). */
  path: z.string().min(1),
  access: FolderAccess,
});
export type WorkspaceFolder = z.infer<typeof WorkspaceFolder>;

export const Workspace = z.object({
  id: Id,
  name: z.string().min(1),
  rootPath: z.string().min(1),
  /** The workspace's CLAUDE.md. */
  instructions: z.string(),
  folders: z.array(WorkspaceFolder),
  agentIds: z.array(Id),
  fileCount: z.number().int().nonnegative(),
  git: z.object({ branch: z.string(), uncommitted: z.number().int().nonnegative() }).nullable(),
  updatedAt: Timestamp,
});
export type Workspace = z.infer<typeof Workspace>;

/** Add a local folder as a workspace. Folders start at Read (nothing is granted silently). */
export const AddWorkspaceInput = z.object({
  rootPath: z.string().min(1),
  /** Defaults to the folder name. */
  name: z.string().min(1).max(60).optional(),
});
export type AddWorkspaceInput = z.infer<typeof AddWorkspaceInput>;

/** One level of the folder picker (the native dialog does this in the real app). */
export const FolderListing = z.object({
  path: z.string(),
  /** Null at the top (the user's home). */
  parent: z.string().nullable(),
  entries: z.array(z.object({ name: z.string(), path: z.string(), hasChildren: z.boolean() })),
});
export type FolderListing = z.infer<typeof FolderListing>;

/* ---------- Agents ---------- */

/** What an agent is doing right now (derived from its latest task). */
export const AgentStatus = z.enum(['running', 'needs_approval', 'idle', 'queued', 'failed']);
export type AgentStatus = z.infer<typeof AgentStatus>;

/**
 * “Always ask before” switches (Permissions tab). They only add approvals on top of the level:
 * Read-only denies these actions anyway, and protected paths / blocked commands are denied for
 * every level (docs/ARCHITECTURE.html §7).
 */
export const AskBefore = z.object({
  delete: z.boolean(),
  /** Terminal commands that are not on the allowlist. */
  commands: z.boolean(),
  /** Email, Slack, web forms: anything that leaves the computer. */
  external: z.boolean(),
  /** Writing outside the folders the workspace grants. */
  outsideWrites: z.boolean(),
});
export type AskBefore = z.infer<typeof AskBefore>;

/** Safe defaults: ask before everything risky. */
export const DEFAULT_ASK_BEFORE: AskBefore = {
  delete: true,
  commands: true,
  external: true,
  outsideWrites: true,
};

export const AgentInput = z.object({
  /** Omit to create a new agent. */
  id: Id.optional(),
  name: z.string().min(1).max(60),
  role: z.string().max(120),
  instructions: z.string(),
  permissionLevel: PermissionLevel,
  /** Integration ids whose tools this agent may use. */
  integrationIds: z.array(Id),
  workspaceIds: z.array(Id),
  /** Commands allowed without asking (Assisted / Autonomous). */
  allowCommands: z.array(z.string()),
  tags: z.array(z.string()),
  templateId: Id.nullable(),
  askBefore: AskBefore,
  /** Memory layers the agent may read (its own agent memory is always included). */
  memoryScopes: z.array(MemoryScope),
});
export type AgentInput = z.infer<typeof AgentInput>;

export const Agent = AgentInput.extend({
  id: Id,
  status: AgentStatus,
  /** One-line “what it's doing / did last”, e.g. “Editing Checkout.tsx · 4/7”. */
  activity: z.string(),
  stats: z.object({
    runs: z.number().int().nonnegative(),
    successRate: z.number().min(0).max(1),
    approvals: z.number().int().nonnegative(),
    avgDurationMs: z.number().int().nonnegative(),
  }),
  createdAt: Timestamp,
  updatedAt: Timestamp,
});
export type Agent = z.infer<typeof Agent>;

/** A sandboxed, read-only try-out from the builder’s test panel (works on unsaved changes). */
export const AgentTestInput = z.object({
  agent: AgentInput,
  workspaceId: Id,
  prompt: z.string().min(1),
});
export type AgentTestInput = z.infer<typeof AgentTestInput>;

/* ---------- Tasks ---------- */

export const TaskStatus = z.enum([
  'queued',
  'running',
  'needs_approval',
  'needs_input',
  'completed',
  'failed',
  'cancelled',
]);
export type TaskStatus = z.infer<typeof TaskStatus>;

export const TERMINAL_TASK_STATUSES: readonly TaskStatus[] = ['completed', 'failed', 'cancelled'];

export const TaskTrigger = z.enum(['manual', 'workflow', 'schedule']);
export type TaskTrigger = z.infer<typeof TaskTrigger>;

export const Task = z.object({
  /** Readable id, e.g. `T-142`. */
  id: Id,
  title: z.string().min(1),
  prompt: z.string(),
  agentId: Id,
  workspaceId: Id,
  trigger: TaskTrigger,
  /** Schedule or workflow label, e.g. “Daily 18:00”. */
  triggerLabel: z.string().nullable(),
  workflowRunId: Id.nullable(),
  status: TaskStatus,
  /** 1 = low … 3 = high. */
  priority: z.number().int().min(1).max(3),
  createdAt: Timestamp,
  startedAt: Timestamp.nullable(),
  endedAt: Timestamp.nullable(),
  /** Claude session id, for resume (real runtime only). */
  sessionId: z.string().nullable(),
  usage: Usage.nullable(),
  /** Final report (Markdown). */
  result: z.string().nullable(),
  error: z.string().nullable(),
  changedFiles: z.array(FileChange),
  /** Progress hint for lists, e.g. “Editing Checkout.tsx · 4/7”. */
  step: z.string().nullable(),
});
export type Task = z.infer<typeof Task>;

export const TaskFilter = z.object({
  status: z.array(TaskStatus).optional(),
  agentId: Id.optional(),
  workspaceId: Id.optional(),
});
export type TaskFilter = z.infer<typeof TaskFilter>;

export const CreateTaskInput = z.object({
  agentId: Id,
  workspaceId: Id,
  prompt: z.string().min(1),
  title: z.string().optional(),
});
export type CreateTaskInput = z.infer<typeof CreateTaskInput>;

/* ---------- Normalized task events (§6) ---------- */

const base = { taskId: Id, seq: z.number().int().nonnegative(), at: Timestamp };

export const TaskEvent = z.discriminatedUnion('type', [
  /** Streamed assistant text (append to the current message). */
  z.object({ ...base, type: z.literal('message.delta'), text: z.string() }),
  /** A message the user sent into the session. */
  z.object({ ...base, type: z.literal('message.user'), text: z.string() }),
  z.object({
    ...base,
    type: z.literal('tool.use'),
    toolUseId: Id,
    tool: z.string(),
    /** Human summary, e.g. “Read src/checkout/Checkout.tsx”. */
    summary: z.string(),
    input: z.record(z.string(), z.unknown()),
  }),
  z.object({
    ...base,
    type: z.literal('tool.result'),
    toolUseId: Id,
    ok: z.boolean(),
    summary: z.string(),
    output: z.string(),
  }),
  z.object({ ...base, type: z.literal('permission.request'), approvalId: Id }),
  z.object({
    ...base,
    type: z.literal('question'),
    questionId: Id,
    text: z.string(),
    options: z.array(z.string()),
  }),
  z.object({ ...base, type: z.literal('question.answer'), questionId: Id, answer: z.string() }),
  z.object({
    ...base,
    type: z.literal('file.changed'),
    path: z.string(),
    change: FileChangeKind,
    additions: z.number().int().nonnegative(),
    deletions: z.number().int().nonnegative(),
    /** Unified diff of this change, when the runtime has one. */
    diff: z.string().optional(),
  }),
  /**
   * The agent's plan / checklist (Claude Code's TodoWrite). Each event replaces the whole list;
   * the latest one is the current plan.
   */
  z.object({
    ...base,
    type: z.literal('plan'),
    items: z.array(
      z.object({ text: z.string(), status: z.enum(['pending', 'in_progress', 'done']) }),
    ),
  }),
  z.object({ ...base, type: z.literal('usage'), usage: Usage }),
  z.object({ ...base, type: z.literal('result'), summary: z.string() }),
  z.object({ ...base, type: z.literal('error'), message: z.string(), code: z.string() }),
  z.object({ ...base, type: z.literal('status'), status: TaskStatus }),
]);
export type TaskEvent = z.infer<typeof TaskEvent>;
export type TaskEventType = TaskEvent['type'];

/* ---------- Approvals & rules (§7) ---------- */

export const ApprovalKind = z.enum([
  'edit',
  'command',
  'external',
  'delete',
  'outside',
  'workflow',
]);
export type ApprovalKind = z.infer<typeof ApprovalKind>;

export const ApprovalStatus = z.enum(['pending', 'approved', 'denied', 'expired']);
export type ApprovalStatus = z.infer<typeof ApprovalStatus>;

export const Approval = z.object({
  id: Id,
  /** Null for a workflow approval node with no task behind it. */
  taskId: Id.nullable(),
  workflowRunId: Id.nullable(),
  agentId: Id.nullable(),
  workspaceId: Id,
  kind: ApprovalKind,
  title: z.string(),
  /** The agent's own explanation. */
  reason: z.string(),
  /** Why policy asked, e.g. “Assisted → edits need approval”. */
  policyReason: z.string(),
  risk: Risk,
  status: ApprovalStatus,
  createdAt: Timestamp,
  expiresAt: Timestamp,
  decidedAt: Timestamp.nullable(),
  decidedBy: z.enum(['user', 'policy', 'timeout']).nullable(),
  note: z.string().nullable(),
  files: z.array(FileChange),
  command: z.string().nullable(),
});
export type Approval = z.infer<typeof Approval>;

export const ApprovalDecision = z.object({
  decision: z.enum(['approve', 'deny', 'always_allow']),
  /** Sent back to the agent with a denial. */
  note: z.string().optional(),
});
export type ApprovalDecision = z.infer<typeof ApprovalDecision>;

/** “Always allow” rule saved from an approval. */
export const Rule = z.object({
  id: Id,
  agentId: Id.nullable(),
  workspaceId: Id.nullable(),
  kind: ApprovalKind,
  /** Glob for paths or a command prefix. */
  pattern: z.string(),
  createdAt: Timestamp,
  sourceApprovalId: Id.nullable(),
});
export type Rule = z.infer<typeof Rule>;

/* ---------- Audit log (never paywalled) ---------- */

export const AuditEntry = z.object({
  id: Id,
  at: Timestamp,
  agentId: Id.nullable(),
  taskId: Id.nullable(),
  action: z.string(),
  decision: z.enum(['allowed', 'approved', 'denied', 'pending', 'stopped']),
  by: z.enum(['user', 'policy', 'allowlist', 'rule', 'timeout']),
});
export type AuditEntry = z.infer<typeof AuditEntry>;

/* ---------- Notifications (unified Inbox) ---------- */

export const Notification = z.object({
  id: Id,
  at: Timestamp,
  kind: z.enum([
    'task_completed',
    'task_failed',
    'approval',
    'question',
    'integration',
    'schedule',
    'memory',
  ]),
  title: z.string(),
  body: z.string(),
  read: z.boolean(),
  /** In-app route to open, e.g. `/tasks/T-142`. */
  href: z.string().nullable(),
});
export type Notification = z.infer<typeof Notification>;
