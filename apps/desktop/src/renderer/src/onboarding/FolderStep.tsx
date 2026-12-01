// Step 4 · Folder & permissions: pick a folder (it becomes a workspace, read-only), review folder
// access and each agent's level (Read-only unless raised), then install the team and start.
import { PermissionLevel, type Settings, type Template } from '@orqivo/shared';
import {
  Avatar,
  Button,
  Card,
  Field,
  PERMISSION_META,
  Select,
  Skeleton,
  Textarea,
  toast,
} from '@orqivo/ui';
import { useNavigate } from '@tanstack/react-router';
import { FolderRoot } from 'lucide-react';
import { useState } from 'react';
import {
  useAddWorkspace,
  useCreateTask,
  useInstallTemplate,
  useSaveSettings,
  useTemplates,
  useWorkspace,
} from '@/client';
import { AccessTree } from '@/agents/AccessTree';
import { FolderPicker, PickedFolder } from './FolderPicker';
import { StepLayout } from './OnboardingPage';
import {
  GOALS,
  initialLevels,
  matchesSuggestions,
  raisedAgents,
  suggestedLevels,
  teamFor,
  type GoalId,
} from './onboarding-logic';

const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

export function FolderStep({
  settings,
  goal,
  workspaceId,
  onWorkspace,
  onBack,
}: {
  settings: Settings;
  goal: GoalId;
  workspaceId: string | undefined;
  onWorkspace: (id: string | undefined) => void;
  onBack?: () => void;
}) {
  const templates = useTemplates();
  const team = templates.data ? teamFor(templates.data, goal) : null;
  if (!team) return <Skeleton className="m-6 h-64" />;
  // keyed by team: a different goal starts the review over
  return (
    <FolderStepFor
      key={team.id}
      team={team}
      settings={settings}
      goal={goal}
      workspaceId={workspaceId}
      onWorkspace={onWorkspace}
      onBack={onBack}
    />
  );
}

function FolderStepFor({
  team,
  settings,
  goal,
  workspaceId,
  onWorkspace,
  onBack,
}: {
  team: Template;
  settings: Settings;
  goal: GoalId;
  workspaceId: string | undefined;
  onWorkspace: (id: string | undefined) => void;
  onBack?: () => void;
}) {
  const navigate = useNavigate();
  const ws = useWorkspace(workspaceId ?? '');
  const addWorkspace = useAddWorkspace();
  const install = useInstallTemplate();
  const createTask = useCreateTask();
  const save = useSaveSettings();

  const defaultLevel = settings.security.defaultPermission;
  const [picked, setPicked] = useState<string | null>(null);
  const [levels, setLevels] = useState(() => initialLevels(team, defaultLevel));
  const [prompt, setPrompt] = useState(GOALS.find((g) => g.id === goal)!.firstPrompt);
  const [busy, setBusy] = useState(false);

  const lead = team.manifest.agents[0]!;
  const raised = raisedAgents(team, levels, defaultLevel);
  // Only offer the shortcut when the template suggests something other than the default.
  const suggestionsDiffer = team.manifest.agents.some((a) => a.permissionLevel !== defaultLevel);
  const chosen = workspaceId && ws.data ? ws.data : null;

  const addFolder = () => {
    if (!picked) return;
    addWorkspace.mutate(
      { rootPath: picked },
      {
        onSuccess: (w) => onWorkspace(w.id),
        onError: (err) => toast.error('Folder not added', { description: message(err) }),
      },
    );
  };

  const start = async () => {
    if (!chosen || !prompt.trim()) return;
    setBusy(true);
    try {
      const { agents } = await install.mutateAsync({
        templateId: team.id,
        workspaceId: chosen.id,
        permissionLevels: levels,
      });
      const first = agents.find((a) => a.name === lead.name) ?? agents[0]!;
      const task = await createTask.mutateAsync({
        agentId: first.id,
        workspaceId: chosen.id,
        prompt: prompt.trim(),
      });
      await save.mutateAsync({ onboarding: { completedAt: new Date().toISOString() } });
      toast.success(`${team.name} installed`, {
        description: `${agents.length} agents in ${chosen.name}. ${first.name} is on your first task.`,
      });
      void navigate({ to: '/tasks/$taskId', params: { taskId: task.id } });
    } catch (err) {
      setBusy(false);
      toast.error('Setup didn’t finish', { description: message(err) });
    }
  };

  return (
    <StepLayout
      step={4}
      title="Choose a folder and review permissions"
      intro="Agents only see the folder you choose. Nothing is granted silently: review what each agent may do, then start."
      footer={
        onBack ? (
          <Button variant="ghost" onClick={onBack}>
            Back
          </Button>
        ) : null
      }
      aside={
        <section aria-label="Review permissions" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-base caps">{team.name}</h2>
            <p className="text-xs text-ink-2">
              Each agent starts {PERMISSION_META[defaultLevel].label}. Raise one only if you want it
              to change things (it still asks first).
            </p>
          </div>
          <ul aria-label="Agent permissions" className="flex flex-col gap-3">
            {team.manifest.agents.map((a) => (
              <li key={a.key} className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <Avatar name={a.name} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">
                    {a.name}
                  </span>
                  <Select
                    size="sm"
                    aria-label={`Permission for ${a.name}`}
                    value={levels[a.key]}
                    onValueChange={(v) =>
                      setLevels((l) => ({ ...l, [a.key]: v as PermissionLevel }))
                    }
                    options={PermissionLevel.options.map((p) => ({
                      value: p,
                      label: PERMISSION_META[p].label,
                    }))}
                    className="w-[124px]"
                  />
                </div>
                {a.permissionLevel !== levels[a.key] ? (
                  <span className="pl-8 text-xs text-ink-2">
                    Template suggests {PERMISSION_META[a.permissionLevel].label}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          {suggestionsDiffer ? (
            <div className="flex flex-wrap gap-2">
              {matchesSuggestions(team, levels) ? (
                <Button size="sm" onClick={() => setLevels(initialLevels(team, defaultLevel))}>
                  Back to {PERMISSION_META[defaultLevel].label}
                </Button>
              ) : (
                <Button size="sm" onClick={() => setLevels(suggestedLevels(team))}>
                  Use template suggestions
                </Button>
              )}
            </div>
          ) : null}
          {raised.length ? (
            <p className="text-xs text-warn-ink" role="status">
              You raised: {raised.join(', ')}. Edits, commands and anything leaving your computer
              still ask you first.
            </p>
          ) : (
            <p className="text-xs text-teal-ink" role="status">
              All agents Read-only: they can read the folders you allow, never change anything.
            </p>
          )}

          <Field
            label="First task"
            hint={`Runs with ${lead.name} as soon as the team is installed.`}
          >
            {(ids) => (
              <Textarea
                {...ids}
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            )}
          </Field>
          <Button
            variant="primary"
            size="lg"
            disabled={!chosen || !prompt.trim() || busy}
            onClick={() => void start()}
          >
            {busy ? 'Installing…' : 'Install team & start'}
          </Button>
          {!chosen ? <p className="text-xs text-ink-2">Choose a folder first.</p> : null}
        </section>
      }
    >
      {chosen ? (
        <Card className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <FolderRoot className="size-5 text-c1" aria-hidden />
            <h2 className="text-[14px] font-semibold">{chosen.name}</h2>
            <span className="min-w-0 flex-1 truncate font-mono text-xs text-ink-2">
              {chosen.rootPath}
            </span>
            <Button variant="ghost" size="sm" onClick={() => onWorkspace(undefined)}>
              Change folder
            </Button>
          </div>
          <h3 className="text-xs font-semibold">Folder access</h3>
          <AccessTree workspaceId={chosen.id} />
        </Card>
      ) : (
        <Card className="flex flex-col gap-3">
          <h2 className="text-[14px] font-semibold">Workspace folder</h2>
          <FolderPicker selected={picked} onSelect={setPicked} />
          <PickedFolder path={picked} busy={addWorkspace.isPending} onUse={addFolder} />
          <p className="text-xs text-ink-2">
            Folders start at Read. Protected paths (like <code>.env</code> files) stay locked.
          </p>
        </Card>
      )}
    </StepLayout>
  );
}
