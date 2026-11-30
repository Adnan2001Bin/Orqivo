import type { Agent, AgentInput } from '@orqivo/shared';
import {
  Avatar,
  Button,
  PermissionChip,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  toast,
} from '@orqivo/ui';
import { useNavigate } from '@tanstack/react-router';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useAgents, useSaveAgent, useSettings } from '@/client';
import { useNewTask } from '@/shell/new-task';
import { useWorkspaceScope } from '@/shell/workspace-scope';
import {
  cleanDraft,
  draftOf,
  emptyDraft,
  isDirty,
  validateDraft,
  type AgentDraft,
} from './agent-logic';
import {
  AccessTab,
  InstructionsTab,
  MemoryTab,
  PermissionsTab,
  ProfileTab,
  ToolsTab,
  TriggersTab,
} from './BuilderTabs';
import { DeleteAgentDialog } from './DeleteAgentDialog';
import { lastOpenedAgent } from './selection';
import { TestPanel } from './TestPanel';

export const BUILDER_TABS = [
  { value: 'profile', label: 'Profile' },
  { value: 'instructions', label: 'Instructions' },
  { value: 'access', label: 'Workspace & access' },
  { value: 'tools', label: 'Tools' },
  { value: 'permissions', label: 'Permissions' },
  { value: 'memory', label: 'Memory' },
  { value: 'triggers', label: 'Triggers' },
] as const;
export type BuilderTab = (typeof BUILDER_TABS)[number]['value'];

export const parseTab = (v: unknown): BuilderTab | undefined =>
  BUILDER_TABS.some((t) => t.value === v) ? (v as BuilderTab) : undefined;

/** New agent (no `agent`) or edit. Waits for settings so a new draft gets the default permission. */
export function AgentBuilder({
  agent,
  tab,
  onTabChange,
}: {
  agent?: Agent;
  tab: BuilderTab;
  onTabChange: (tab: BuilderTab) => void;
}) {
  const settings = useSettings();
  if (!agent && !settings.data) return null;
  return (
    <BuilderForm
      key={agent?.id ?? 'new'}
      agent={agent}
      initial={agent ? draftOf(agent) : emptyDraft(settings.data!.security.defaultPermission, null)}
      tab={tab}
      onTabChange={onTabChange}
    />
  );
}

function BuilderForm({
  agent,
  initial,
  tab,
  onTabChange,
}: {
  agent?: Agent;
  initial: AgentDraft;
  tab: BuilderTab;
  onTabChange: (tab: BuilderTab) => void;
}) {
  const { workspaceId: scoped } = useWorkspaceScope();
  const [original, setOriginal] = useState<AgentDraft>(() =>
    agent || !scoped ? initial : { ...initial, workspaceIds: [scoped] },
  );
  const [draft, setDraft] = useState<AgentDraft>(original);
  const [showErrors, setShowErrors] = useState(false);
  const [accessWs, setAccessWs] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const agents = useAgents();
  const save = useSaveAgent();
  const navigate = useNavigate();
  const { openNewTask } = useNewTask();

  const patch = (p: Partial<AgentInput>) => setDraft((d) => ({ ...d, ...p }));
  const errors = validateDraft(draft, agents.data ?? []);
  const hasErrors = Object.keys(errors).length > 0;
  const dirty = isDirty(draft, original);
  const isNew = !draft.id;
  // the workspace shown in the access tab and used by test runs
  const workspaceId =
    accessWs && draft.workspaceIds.includes(accessWs) ? accessWs : (draft.workspaceIds[0] ?? null);

  const submit = () => {
    if (hasErrors) {
      setShowErrors(true);
      onTabChange('profile');
      toast.error('Can’t save yet', { description: Object.values(errors)[0] });
      return;
    }
    save.mutate(cleanDraft(draft), {
      onSuccess: (saved) => {
        const next = draftOf(saved);
        setOriginal(next);
        setDraft(next);
        setShowErrors(false);
        lastOpenedAgent.set(saved.id);
        if (isNew) {
          toast.success(`${saved.name} created`, {
            description: 'Try it in the test panel, or give it a task.',
          });
          void navigate({
            to: '/agents/$agentId',
            params: { agentId: saved.id },
            search: { tab },
            replace: true,
          });
        } else toast.success('Agent saved');
      },
      onError: (err) => toast.error('Could not save the agent', { description: String(err) }),
    });
  };

  const name = draft.name.trim();
  return (
    <section
      aria-label={isNew ? 'New agent' : `Edit ${agent?.name ?? 'agent'}`}
      className="flex flex-col gap-4"
    >
      <header className="flex min-w-0 flex-wrap items-center gap-3">
        <Avatar name={name || 'New agent'} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-lg caps">
            {isNew ? 'New agent' : agent?.name}
          </h1>
          <p className="flex items-center gap-2 truncate text-[13px] text-ink-2">
            <PermissionChip level={draft.permissionLevel} />
            <span className="truncate">
              {isNew ? name || 'Not saved yet' : draft.role || 'No role yet'}
              {dirty ? ' · unsaved changes' : ''}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isNew ? (
            <Button variant="danger" onClick={() => setDeleting(true)}>
              <Trash2 aria-hidden />
              Delete
            </Button>
          ) : null}
          <Button
            variant="ghost"
            disabled={!dirty}
            onClick={() => {
              setDraft(original);
              setShowErrors(false);
            }}
          >
            Discard
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            disabled={save.isPending || (!isNew && !dirty)}
          >
            {save.isPending ? 'Saving…' : isNew ? 'Create agent' : 'Save agent'}
          </Button>
        </div>
      </header>

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Tabs
          value={tab}
          onValueChange={(v) => onTabChange(v as BuilderTab)}
          className="flex min-w-0 flex-col gap-3"
        >
          <TabsList aria-label="Agent settings" className="overflow-x-auto">
            {BUILDER_TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="profile">
            <ProfileTab draft={draft} patch={patch} errors={showErrors ? errors : {}} />
          </TabsContent>
          <TabsContent value="instructions">
            <InstructionsTab draft={draft} patch={patch} />
          </TabsContent>
          <TabsContent value="access">
            <AccessTab draft={draft} workspaceId={workspaceId} onWorkspaceChange={setAccessWs} />
          </TabsContent>
          <TabsContent value="tools">
            <ToolsTab draft={draft} patch={patch} />
          </TabsContent>
          <TabsContent value="permissions">
            <PermissionsTab draft={draft} patch={patch} />
          </TabsContent>
          <TabsContent value="memory">
            <MemoryTab draft={draft} patch={patch} />
          </TabsContent>
          <TabsContent value="triggers">
            <TriggersTab
              agentId={draft.id ?? null}
              onNewTask={() =>
                openNewTask({ agentId: draft.id, workspaceId: workspaceId ?? undefined })
              }
            />
          </TabsContent>
        </Tabs>
        <TestPanel draft={cleanDraft(draft)} workspaceId={workspaceId} />
      </div>

      {agent ? (
        <DeleteAgentDialog
          agent={deleting ? agent : null}
          onClose={() => setDeleting(false)}
          onDeleted={() => {
            lastOpenedAgent.set(null);
            void navigate({ to: '/agents' });
          }}
        />
      ) : null}
    </section>
  );
}
