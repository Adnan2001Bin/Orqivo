// The mock's whole state in one serializable object (persisted to storage as JSON).
import type {
  Agent,
  Approval,
  AuditEntry,
  Integration,
  Memory,
  Notification,
  PlanId,
  Rule,
  RuntimeStatus,
  Settings,
  Task,
  TaskEvent,
  Template,
  Usage,
  Workflow,
  WorkflowRun,
  Workspace,
} from '@orqivo/shared';

/** Bump when the stored shape changes: older saved data is replaced by a fresh seed. */
export const DB_VERSION = 3;

export interface DayStats {
  /** YYYY-MM-DD */
  day: string;
  completed: number;
  failed: number;
  usage: Usage;
}

export interface MockDb {
  version: number;
  workspaces: Workspace[];
  agents: Agent[];
  tasks: Task[];
  events: Record<string, TaskEvent[]>;
  approvals: Approval[];
  rules: Rule[];
  workflows: Workflow[];
  workflowRuns: WorkflowRun[];
  memories: Memory[];
  integrations: Integration[];
  templates: Template[];
  settings: Settings;
  entitlements: { plan: PlanId; cohort: 'founding' | 'beta' | 'paid' };
  runtime: RuntimeStatus;
  audit: AuditEntry[];
  notifications: Notification[];
  /** Finished-task history before “now” (30 days, oldest first). Live tasks are added on top. */
  history: DayStats[];
  /** Tasks per agent in the last 7 days (seeded history). */
  agentHistory: Record<string, { tasks: number; successRate: number }>;
  scheduledByAgent: { agentId: string; count: number }[];
  heatmap: number[][];
  counters: Record<
    | 'task'
    | 'approval'
    | 'rule'
    | 'memory'
    | 'audit'
    | 'notification'
    | 'run'
    | 'tool'
    | 'question',
    number
  >;
  /** Highest seeded task number: metrics add live tasks above it on top of `history`. */
  seedTaskMax: number;
  /** Tasks / workflow runs driven by a running scenario (not resumable after a reload). */
  liveTaskIds: string[];
  liveRunIds: string[];
  /** Which scenario created a task, so Retry can run it again. */
  taskScenario: Record<string, string>;
}

export function nextId(db: MockDb, kind: keyof MockDb['counters'], prefix: string): string {
  db.counters[kind] += 1;
  return `${prefix}${db.counters[kind]}`;
}
