// Query keys. The first element is the EntityKind, so a `changed` event from the client
// invalidates everything of that kind with one call.
import type { ApprovalStatus, MemoryFilter, MetricsRange, TaskFilter } from '@orqivo/shared';

export const keys = {
  workspaces: () => ['workspaces'] as const,
  workspace: (id: string) => ['workspaces', id] as const,
  agents: () => ['agents'] as const,
  agent: (id: string) => ['agents', id] as const,
  tasks: (filter: TaskFilter = {}) => ['tasks', 'list', filter] as const,
  task: (id: string) => ['tasks', 'detail', id] as const,
  /** Not an EntityKind: kept current by live `task.event`s, not by invalidation. */
  taskEvents: (id: string) => ['taskEvents', id] as const,
  approvals: (filter: { status?: ApprovalStatus } = {}) => ['approvals', 'list', filter] as const,
  approval: (id: string) => ['approvals', 'detail', id] as const,
  rules: () => ['rules'] as const,
  workflows: () => ['workflows', 'list'] as const,
  workflow: (id: string) => ['workflows', 'detail', id] as const,
  workflowRuns: (workflowId?: string) => ['workflowRuns', 'list', workflowId ?? null] as const,
  workflowRun: (id: string) => ['workflowRuns', 'detail', id] as const,
  memories: (filter: MemoryFilter = {}) => ['memories', filter] as const,
  integrations: () => ['integrations'] as const,
  templates: () => ['templates'] as const,
  settings: () => ['settings'] as const,
  entitlements: () => ['entitlements'] as const,
  runtime: () => ['runtime'] as const,
  metrics: (range: MetricsRange) => ['metrics', range] as const,
  audit: () => ['audit'] as const,
  notifications: () => ['notifications'] as const,
};
