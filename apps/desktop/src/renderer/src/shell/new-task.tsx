import { Button, Dialog, DialogContent, Field, Select, Textarea, toast } from '@orqivo/ui';
import { Link, useNavigate } from '@tanstack/react-router';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useAgents, useCreateTask, useWorkspaces } from '@/client';
import { useWorkspaceScope } from './workspace-scope';

export interface NewTaskPreset {
  agentId?: string;
  workspaceId?: string;
}

const Ctx = createContext<{ openNewTask: (preset?: NewTaskPreset) => void } | null>(null);

/** “New task” from the sidebar, the palette or Ctrl+N: agent + workspace + prompt → session. */
export function NewTaskProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<NewTaskPreset>({});
  const openNewTask = useCallback((p?: NewTaskPreset) => {
    setPreset(p ?? {});
    setOpen(true);
  }, []);
  const value = useMemo(() => ({ openNewTask }), [openNewTask]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        {open ? <NewTaskForm preset={preset} onDone={() => setOpen(false)} /> : null}
      </Dialog>
    </Ctx.Provider>
  );
}

function NewTaskForm({ preset, onDone }: { preset: NewTaskPreset; onDone: () => void }) {
  const agents = useAgents();
  const workspaces = useWorkspaces();
  const { workspaceId: scoped } = useWorkspaceScope();
  const create = useCreateTask();
  const navigate = useNavigate();
  const [agentId, setAgentId] = useState(preset.agentId ?? '');
  const [workspaceId, setWorkspaceId] = useState(
    preset.workspaceId ??
      (preset.agentId
        ? (agents.data?.find((a) => a.id === preset.agentId)?.workspaceIds[0] ?? scoped ?? '')
        : (scoped ?? '')),
  );
  const [prompt, setPrompt] = useState('');

  const agent = agents.data?.find((a) => a.id === agentId);
  const ready = agentId && workspaceId && prompt.trim();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    create.mutate(
      { agentId, workspaceId, prompt: prompt.trim() },
      {
        onSuccess: (task) => {
          onDone();
          toast.success(`${task.id} started`, { description: task.title });
          void navigate({ to: '/tasks/$taskId', params: { taskId: task.id } });
        },
        onError: (err) => toast.error('Could not start the task', { description: String(err) }),
      },
    );
  };

  return (
    <DialogContent
      title="New task"
      description="Pick an agent and a workspace, then say what to do."
      className="w-[min(560px,calc(100vw-32px))]"
    >
      <form id="new-task" onSubmit={submit} className="flex flex-col gap-3">
        {agents.data?.length === 0 ? (
          <p role="status" className="rounded-in border border-line bg-surface-2 p-2.5 text-xs">
            You have no agents yet.{' '}
            <Link to="/marketplace" onClick={onDone} className="font-semibold underline">
              Browse templates
            </Link>{' '}
            to install a ready-made team, or{' '}
            <Link to="/agents/new" onClick={onDone} className="font-semibold underline">
              create an agent
            </Link>
            .
          </p>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Agent">
            {(ids) => (
              <Select
                {...ids}
                value={agentId}
                onValueChange={(v) => {
                  setAgentId(v);
                  const a = agents.data?.find((x) => x.id === v);
                  if (!workspaceId && a?.workspaceIds[0]) setWorkspaceId(a.workspaceIds[0]);
                }}
                placeholder="Choose an agent"
                options={(agents.data ?? []).map((a) => ({ value: a.id, label: a.name }))}
              />
            )}
          </Field>
          <Field label="Workspace">
            {(ids) => (
              <Select
                {...ids}
                value={workspaceId}
                onValueChange={setWorkspaceId}
                placeholder="Choose a workspace"
                options={(workspaces.data ?? []).map((w) => ({ value: w.id, label: w.name }))}
              />
            )}
          </Field>
        </div>
        <Field
          label="What should it do?"
          hint={agent ? `${agent.name} · ${agent.role}` : 'Plain words are fine.'}
        >
          {(ids) => (
            <Textarea
              {...ids}
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Fix the failing checkout test and explain the cause"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(e);
              }}
            />
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!ready || create.isPending}>
            {create.isPending ? 'Starting…' : 'Start task'}
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}

export function useNewTask() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useNewTask must be used inside <NewTaskProvider>');
  return v;
}
