import type { Task, Workspace } from '@orqivo/shared';
import { Button, Dialog, DialogClose, DialogContent, toast } from '@orqivo/ui';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { keys, useClient, useStopAll } from '@/client';
import { isActive } from './live-counts';

export interface StopAllPlan {
  active: Task[];
  /** Workspaces with active tasks that have uncommitted work (task changes or a dirty git tree). */
  uncommitted: { workspace: Workspace | null; workspaceId: string; files: number }[];
  needsConfirm: boolean;
}

/** What Stop all would do. It asks first only when stopping could leave uncommitted changes. */
export function planStopAll(tasks: readonly Task[], workspaces: readonly Workspace[]): StopAllPlan {
  const active = tasks.filter(isActive);
  const byWs = new Map<string, number>();
  for (const t of active)
    byWs.set(t.workspaceId, (byWs.get(t.workspaceId) ?? 0) + t.changedFiles.length);
  const uncommitted = [...byWs]
    .map(([workspaceId, taskFiles]) => {
      const workspace = workspaces.find((w) => w.id === workspaceId) ?? null;
      return { workspace, workspaceId, files: taskFiles + (workspace?.git?.uncommitted ?? 0) };
    })
    .filter((u) => u.files > 0);
  return { active, uncommitted, needsConfirm: uncommitted.length > 0 };
}

interface StopAllContextValue {
  /** Stop everything; shows the confirm dialog first when there are uncommitted changes. */
  requestStopAll: () => void;
}

const Ctx = createContext<StopAllContextValue | null>(null);

export function StopAllProvider({ children }: { children: ReactNode }) {
  const client = useClient();
  const qc = useQueryClient();
  const stopAll = useStopAll();
  const [plan, setPlan] = useState<StopAllPlan | null>(null);

  const run = useCallback(() => {
    setPlan(null);
    stopAll.mutate(undefined, {
      onSuccess: ({ cancelledTaskIds: ids }) =>
        toast.success(ids.length === 1 ? 'Stopped 1 task' : `Stopped ${ids.length} tasks`, {
          description: 'Every running and waiting session was cancelled.',
        }),
      onError: (e) => toast.error('Stop all failed', { description: String(e) }),
    });
  }, [stopAll]);

  const requestStopAll = useCallback(() => {
    // Fresh data, not whatever a page happened to cache: this is the kill switch.
    void Promise.all([
      qc.fetchQuery({
        queryKey: keys.tasks({}),
        queryFn: () => client.listTasks({}),
        staleTime: 0,
      }),
      qc.fetchQuery({ queryKey: keys.workspaces(), queryFn: () => client.listWorkspaces() }),
    ]).then(([tasks, workspaces]) => {
      const p = planStopAll(tasks, workspaces);
      if (p.active.length === 0) {
        toast('Nothing is running', { description: 'There are no active sessions to stop.' });
        return;
      }
      if (p.needsConfirm) setPlan(p);
      else run();
    });
  }, [client, qc, run]);

  const value = useMemo(() => ({ requestStopAll }), [requestStopAll]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <Dialog open={plan !== null} onOpenChange={(o) => !o && setPlan(null)}>
        {plan ? (
          <DialogContent
            title="Stop all agents?"
            description={`${plan.active.length} active ${plan.active.length === 1 ? 'session' : 'sessions'} will be cancelled. Some workspaces have uncommitted changes; they stay on disk and you can review or revert them later.`}
            footer={
              <>
                <DialogClose asChild>
                  <Button variant="secondary">Keep running</Button>
                </DialogClose>
                <Button variant="stop" onClick={run}>
                  Stop all
                </Button>
              </>
            }
          >
            <ul aria-label="Uncommitted changes" className="flex flex-col gap-1.5 text-[13px]">
              {plan.uncommitted.map((u) => (
                <li
                  key={u.workspaceId}
                  className="flex items-center justify-between gap-3 rounded-in border border-line bg-surface-2 px-3 py-2"
                >
                  <span className="truncate">{u.workspace?.name ?? u.workspaceId}</span>
                  <span className="flex-none font-mono text-xs text-warn-ink">
                    {u.files} uncommitted {u.files === 1 ? 'file' : 'files'}
                  </span>
                </li>
              ))}
            </ul>
          </DialogContent>
        ) : null}
      </Dialog>
    </Ctx.Provider>
  );
}

export function useStopAllAction(): StopAllContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStopAllAction must be used inside <StopAllProvider>');
  return v;
}
