// TanStack Query hooks over OrqivoClient: one query hook per resource, one mutation hook per
// command. Mutations that users expect to feel instant update the cache optimistically and roll
// back on error; the client's `changed` events then bring the real data.
import type {
  AddWorkspaceInput,
  AgentInput,
  AgentTestInput,
  Approval,
  ApprovalDecision,
  ApprovalStatus,
  CreateTaskInput,
  FolderAccess,
  InstallTemplateInput,
  MemoryFilter,
  MemoryInput,
  MetricsRange,
  Notification,
  Settings,
  SettingsPatch,
  Task,
  TaskFilter,
  WorkflowInput,
} from '@orqivo/shared';
import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useClient } from './ClientProvider';
import { keys } from './keys';

/* ---------------- queries ---------------- */

export const useWorkspaces = () => {
  const c = useClient();
  return useQuery({ queryKey: keys.workspaces(), queryFn: () => c.listWorkspaces() });
};
export const useWorkspace = (id: string) => {
  const c = useClient();
  return useQuery({
    queryKey: keys.workspace(id),
    queryFn: () => c.getWorkspace(id),
    enabled: !!id,
  });
};
export const useAgents = () => {
  const c = useClient();
  return useQuery({ queryKey: keys.agents(), queryFn: () => c.listAgents() });
};
export const useAgent = (id: string) => {
  const c = useClient();
  return useQuery({ queryKey: keys.agent(id), queryFn: () => c.getAgent(id), enabled: !!id });
};
export const useTasks = (filter: TaskFilter = {}) => {
  const c = useClient();
  return useQuery({ queryKey: keys.tasks(filter), queryFn: () => c.listTasks(filter) });
};
export const useTask = (id: string | null) => {
  const c = useClient();
  return useQuery({ queryKey: keys.task(id ?? ''), queryFn: () => c.getTask(id!), enabled: !!id });
};
/** A task's events, kept live by ClientProvider (appended as they stream in). */
export const useTaskEvents = (id: string | null) => {
  const c = useClient();
  return useQuery({
    queryKey: keys.taskEvents(id ?? ''),
    queryFn: () => c.listTaskEvents(id!),
    enabled: !!id,
    staleTime: Infinity,
  });
};
export const useApprovals = (filter: { status?: ApprovalStatus } = {}) => {
  const c = useClient();
  return useQuery({ queryKey: keys.approvals(filter), queryFn: () => c.listApprovals(filter) });
};
export const useApproval = (id: string | null) => {
  const c = useClient();
  return useQuery({
    queryKey: keys.approval(id ?? ''),
    queryFn: () => c.getApproval(id!),
    enabled: !!id,
  });
};
export const useRules = () => {
  const c = useClient();
  return useQuery({ queryKey: keys.rules(), queryFn: () => c.listRules() });
};
export const useWorkflows = () => {
  const c = useClient();
  return useQuery({ queryKey: keys.workflows(), queryFn: () => c.listWorkflows() });
};
export const useWorkflow = (id: string) => {
  const c = useClient();
  return useQuery({ queryKey: keys.workflow(id), queryFn: () => c.getWorkflow(id), enabled: !!id });
};
export const useWorkflowRuns = (workflowId?: string) => {
  const c = useClient();
  return useQuery({
    queryKey: keys.workflowRuns(workflowId),
    queryFn: () => c.listWorkflowRuns(workflowId),
  });
};
export const useWorkflowRun = (id: string | null) => {
  const c = useClient();
  return useQuery({
    queryKey: keys.workflowRun(id ?? ''),
    queryFn: () => c.getWorkflowRun(id!),
    enabled: !!id,
  });
};
export const useMemories = (filter: MemoryFilter = {}) => {
  const c = useClient();
  return useQuery({ queryKey: keys.memories(filter), queryFn: () => c.listMemories(filter) });
};
export const useIntegrations = () => {
  const c = useClient();
  return useQuery({ queryKey: keys.integrations(), queryFn: () => c.listIntegrations() });
};
export const useTemplates = () => {
  const c = useClient();
  return useQuery({ queryKey: keys.templates(), queryFn: () => c.listTemplates() });
};
export const useSettings = () => {
  const c = useClient();
  return useQuery({ queryKey: keys.settings(), queryFn: () => c.getSettings() });
};
export const useEntitlements = () => {
  const c = useClient();
  return useQuery({ queryKey: keys.entitlements(), queryFn: () => c.getEntitlements() });
};
export const useRuntimeStatus = () => {
  const c = useClient();
  return useQuery({ queryKey: keys.runtime(), queryFn: () => c.getRuntimeStatus() });
};
export const useMetrics = (range: MetricsRange) => {
  const c = useClient();
  return useQuery({ queryKey: keys.metrics(range), queryFn: () => c.getMetrics(range) });
};
export const useAuditLog = () => {
  const c = useClient();
  return useQuery({ queryKey: keys.audit(), queryFn: () => c.listAuditLog() });
};
export const useNotifications = () => {
  const c = useClient();
  return useQuery({ queryKey: keys.notifications(), queryFn: () => c.listNotifications() });
};

/* ---------------- optimistic helper ---------------- */

type Patch = { prefix: QueryKey; update: (old: unknown) => unknown };

/** Apply cache patches now; return a rollback for onError. */
function useOptimistic() {
  const qc = useQueryClient();
  return async (patches: Patch[]) => {
    const snapshots: [QueryKey, unknown][] = [];
    for (const p of patches) {
      await qc.cancelQueries({ queryKey: p.prefix });
      for (const [key, data] of qc.getQueriesData({ queryKey: p.prefix })) {
        if (data === undefined) continue;
        snapshots.push([key, data]);
        qc.setQueryData(key, p.update(data));
      }
    }
    // restore newest snapshot first, so overlapping patches roll back to the original data
    return () => {
      for (const [key, data] of snapshots.reverse()) qc.setQueryData(key, data);
    };
  };
}

const mapList =
  <T extends { id: string }>(id: string, patch: (x: T) => T) =>
  (old: unknown) =>
    Array.isArray(old)
      ? (old as T[]).map((x) => (x.id === id ? patch(x) : x))
      : old && (old as T).id === id
        ? patch(old as T)
        : old;

/* ---------------- mutations ---------------- */

export const useCreateTask = () => {
  const c = useClient();
  return useMutation({ mutationFn: (input: CreateTaskInput) => c.createTask(input) });
};

export const useSendMessage = () => {
  const c = useClient();
  return useMutation({
    mutationFn: ({ taskId, text }: { taskId: string; text: string }) => c.sendMessage(taskId, text),
  });
};

export const useAnswerQuestion = () => {
  const c = useClient();
  return useMutation({
    mutationFn: ({
      taskId,
      questionId,
      answer,
    }: {
      taskId: string;
      questionId: string;
      answer: string;
    }) => c.answerQuestion(taskId, questionId, answer),
  });
};

/** Approve / deny: the card leaves the pending list immediately. */
export const useDecideApproval = () => {
  const c = useClient();
  const optimistic = useOptimistic();
  return useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: ApprovalDecision }) =>
      c.decideApproval(id, decision),
    onMutate: ({ id, decision }) =>
      optimistic([
        {
          prefix: ['approvals'],
          update: mapList<Approval>(id, (a) => ({
            ...a,
            status: decision.decision === 'deny' ? 'denied' : 'approved',
            note: decision.note ?? null,
          })),
        },
        {
          prefix: ['approvals', 'list', { status: 'pending' }],
          update: (old) =>
            Array.isArray(old) ? (old as Approval[]).filter((a) => a.id !== id) : old,
        },
      ]),
    onError: (_e, _v, rollback) => rollback?.(),
  });
};

export const useCancelTask = () => {
  const c = useClient();
  const optimistic = useOptimistic();
  return useMutation({
    mutationFn: (taskId: string) => c.cancelTask(taskId),
    onMutate: (taskId) =>
      optimistic([
        {
          prefix: ['tasks'],
          update: mapList<Task>(taskId, (t) => ({ ...t, status: 'cancelled' })),
        },
      ]),
    onError: (_e, _v, rollback) => rollback?.(),
  });
};

export const useRetryTask = () => {
  const c = useClient();
  return useMutation({ mutationFn: (taskId: string) => c.retryTask(taskId) });
};

export const useStopAll = () => {
  const c = useClient();
  const optimistic = useOptimistic();
  const active = new Set<Task['status']>(['queued', 'running', 'needs_approval', 'needs_input']);
  return useMutation({
    mutationFn: () => c.stopAll(),
    onMutate: () =>
      optimistic([
        {
          prefix: ['tasks'],
          update: (old) => {
            const stop = (t: Task) =>
              active.has(t.status) ? { ...t, status: 'cancelled' as const } : t;
            return Array.isArray(old) ? (old as Task[]).map(stop) : old ? stop(old as Task) : old;
          },
        },
      ]),
    onError: (_e, _v, rollback) => rollback?.(),
  });
};

export const useRevertChanges = () => {
  const c = useClient();
  return useMutation({
    mutationFn: ({ taskId, path }: { taskId: string; path?: string }) =>
      c.revertChanges(taskId, path),
  });
};

export const useSaveAgent = () => {
  const c = useClient();
  return useMutation({ mutationFn: (input: AgentInput) => c.saveAgent(input) });
};

/** Sandbox try-out from the builder: resolves with the test id its events stream under. */
export const useTestAgent = () => {
  const c = useClient();
  return useMutation({ mutationFn: (input: AgentTestInput) => c.testAgent(input) });
};

export const useDeleteAgent = () => {
  const c = useClient();
  const optimistic = useOptimistic();
  return useMutation({
    mutationFn: (id: string) => c.deleteAgent(id),
    onMutate: (id) =>
      optimistic([
        {
          prefix: keys.agents(),
          update: (old) =>
            Array.isArray(old) ? old.filter((a: { id: string }) => a.id !== id) : old,
        },
      ]),
    onError: (_e, _v, rollback) => rollback?.(),
  });
};

export const useSetFolderAccess = () => {
  const c = useClient();
  return useMutation({
    mutationFn: ({
      workspaceId,
      path,
      access,
    }: {
      workspaceId: string;
      path: string;
      access: FolderAccess;
    }) => c.setFolderAccess(workspaceId, path, access),
  });
};

export const useSaveMemory = () => {
  const c = useClient();
  return useMutation({ mutationFn: (input: MemoryInput) => c.saveMemory(input) });
};

export const useDeleteMemory = () => {
  const c = useClient();
  const optimistic = useOptimistic();
  return useMutation({
    mutationFn: (id: string) => c.deleteMemory(id),
    onMutate: (id) =>
      optimistic([
        {
          prefix: ['memories'],
          update: (old) =>
            Array.isArray(old) ? old.filter((m: { id: string }) => m.id !== id) : old,
        },
      ]),
    onError: (_e, _v, rollback) => rollback?.(),
  });
};

/** One level of the folder picker. Not cached as an entity: folders don't emit `changed`. */
export const useFolderListing = (path: string | null, enabled = true) => {
  const c = useClient();
  return useQuery({
    queryKey: ['folders', path ?? '~'] as const,
    queryFn: () => c.browseFolders(path ?? undefined),
    enabled,
    staleTime: 60_000,
  });
};

export const useAddWorkspace = () => {
  const c = useClient();
  return useMutation({ mutationFn: (input: AddWorkspaceInput) => c.addWorkspace(input) });
};

export const useConnectApiKey = () => {
  const c = useClient();
  return useMutation({ mutationFn: (apiKey: string) => c.connectApiKey(apiKey) });
};

export const useRunSystemCheck = () => {
  const c = useClient();
  return useMutation({ mutationFn: () => c.runSystemCheck() });
};

export const useInstallTemplate = () => {
  const c = useClient();
  return useMutation({ mutationFn: (input: InstallTemplateInput) => c.installTemplate(input) });
};

export const useConnectIntegration = () => {
  const c = useClient();
  return useMutation({ mutationFn: (id: string) => c.connectIntegration(id) });
};

export const useDisconnectIntegration = () => {
  const c = useClient();
  return useMutation({ mutationFn: (id: string) => c.disconnectIntegration(id) });
};

export const useSaveWorkflow = () => {
  const c = useClient();
  return useMutation({ mutationFn: (input: WorkflowInput) => c.saveWorkflow(input) });
};

export const useRunWorkflow = () => {
  const c = useClient();
  return useMutation({ mutationFn: (id: string) => c.runWorkflow(id) });
};

/** Settings apply instantly (toggles, theme); the server copy replaces them when it arrives. */
export const useSaveSettings = () => {
  const c = useClient();
  const optimistic = useOptimistic();
  return useMutation({
    mutationFn: (patch: SettingsPatch) => c.saveSettings(patch),
    onMutate: (patch) =>
      optimistic([
        {
          prefix: keys.settings(),
          update: (old) => {
            if (!old) return old;
            const s = old as Settings;
            const merged: Record<string, unknown> = { ...s };
            for (const [k, v] of Object.entries(patch))
              merged[k] = { ...(s as Record<string, object>)[k], ...(v as object) };
            return merged;
          },
        },
      ]),
    onError: (_e, _v, rollback) => rollback?.(),
  });
};

export const useMarkNotificationsRead = () => {
  const c = useClient();
  const optimistic = useOptimistic();
  return useMutation({
    mutationFn: (ids: string[]) => c.markNotificationsRead(ids),
    onMutate: (ids) =>
      optimistic([
        {
          prefix: keys.notifications(),
          update: (old) =>
            Array.isArray(old)
              ? (old as Notification[]).map((n) => (ids.includes(n.id) ? { ...n, read: true } : n))
              : old,
        },
      ]),
    onError: (_e, _v, rollback) => rollback?.(),
  });
};
