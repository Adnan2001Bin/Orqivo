// Workflows and runs (docs/ARCHITECTURE.html §8).
import { z } from 'zod';
import { Id, Timestamp } from './common';

export const WorkflowTrigger = z.discriminatedUnion('type', [
  z.object({ type: z.literal('manual') }),
  z.object({
    type: z.literal('schedule'),
    cron: z.string(),
    /** Human label, e.g. “Every Monday 09:00”. */
    label: z.string(),
    missed: z.enum(['run_on_wake', 'skip']),
  }),
]);
export type WorkflowTrigger = z.infer<typeof WorkflowTrigger>;

const nodeBase = {
  id: Id,
  label: z.string(),
  /** Canvas position. */
  position: z.object({ x: z.number(), y: z.number() }),
};

export const WorkflowNode = z.discriminatedUnion('type', [
  z.object({
    ...nodeBase,
    type: z.literal('agent'),
    agentId: Id,
    /** Prompt template: {{inputs.x}}, {{nodes.<id>.output}}. */
    prompt: z.string(),
    retries: z.number().int().min(0).max(5),
  }),
  z.object({
    ...nodeBase,
    type: z.literal('approval'),
    timeoutHours: z.number().positive(),
    /** Node to go back to on “request changes”. */
    onChanges: Id.nullable(),
  }),
  z.object({ ...nodeBase, type: z.literal('condition'), expression: z.string() }),
  z.object({
    ...nodeBase,
    type: z.literal('action'),
    tool: z.string(),
    params: z.record(z.string(), z.string()),
  }),
  z.object({ ...nodeBase, type: z.literal('delay'), minutes: z.number().nonnegative() }),
  z.object({ ...nodeBase, type: z.literal('notify'), message: z.string() }),
]);
export type WorkflowNode = z.infer<typeof WorkflowNode>;

export const WorkflowInput = z.object({
  id: Id.optional(),
  name: z.string().min(1),
  description: z.string(),
  enabled: z.boolean(),
  trigger: WorkflowTrigger,
  inputs: z.record(z.string(), z.string()),
  nodes: z.array(WorkflowNode),
  /** [from, to] node ids. */
  edges: z.array(z.tuple([Id, Id])),
  workspaceId: Id,
});
export type WorkflowInput = z.infer<typeof WorkflowInput>;

export const Workflow = WorkflowInput.extend({
  id: Id,
  version: z.number().int().positive(),
  lastRunAt: Timestamp.nullable(),
  nextRunAt: Timestamp.nullable(),
  updatedAt: Timestamp,
});
export type Workflow = z.infer<typeof Workflow>;

export const WorkflowRunStatus = z.enum([
  'queued',
  'running',
  'waiting_approval',
  'retrying',
  'succeeded',
  'failed',
  'cancelled',
]);
export type WorkflowRunStatus = z.infer<typeof WorkflowRunStatus>;

export const NodeRunStatus = z.enum([
  'pending',
  'running',
  'waiting',
  'succeeded',
  'failed',
  'skipped',
]);
export type NodeRunStatus = z.infer<typeof NodeRunStatus>;

export const NodeRun = z.object({
  status: NodeRunStatus,
  taskId: Id.nullable(),
  approvalId: Id.nullable(),
  output: z.string().nullable(),
  startedAt: Timestamp.nullable(),
  endedAt: Timestamp.nullable(),
});
export type NodeRun = z.infer<typeof NodeRun>;

export const WorkflowRun = z.object({
  id: Id,
  workflowId: Id,
  workflowVersion: z.number().int().positive(),
  trigger: z.enum(['manual', 'schedule']),
  status: WorkflowRunStatus,
  startedAt: Timestamp,
  endedAt: Timestamp.nullable(),
  nodes: z.record(Id, NodeRun),
  error: z.string().nullable(),
});
export type WorkflowRun = z.infer<typeof WorkflowRun>;
