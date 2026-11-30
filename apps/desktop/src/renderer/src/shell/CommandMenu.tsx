import { CommandPalette, toast, useTheme, type CommandItem } from '@orqivo/ui';
import { useNavigate } from '@tanstack/react-router';
import { CircleStop, FolderOpen, Moon, Play, Plus, Settings, Sun } from 'lucide-react';
import { createElement } from 'react';
import { useRunWorkflow, useWorkflows, useWorkspaces } from '@/client';
import { NAV_GROUPS, SETTINGS_PAGES } from './nav';
import { useNewTask } from './new-task';
import { useStopAllAction } from './stop-all';
import { useWorkspaceScope } from './workspace-scope';

/** Ctrl K: jump anywhere, New task, Stop all, run a workflow, go to a workspace. */
export function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { openNewTask } = useNewTask();
  const { requestStopAll } = useStopAllAction();
  const { setWorkspaceId } = useWorkspaceScope();
  const { data: workflows = [] } = useWorkflows();
  const { data: workspaces = [] } = useWorkspaces();
  const runWorkflow = useRunWorkflow();
  const { resolved, setSettings } = useTheme();

  const items: CommandItem[] = [
    {
      id: 'new-task',
      group: 'Actions',
      label: 'New task',
      icon: <Plus aria-hidden />,
      keywords: ['create', 'start', 'run agent'],
      onSelect: () => openNewTask(),
    },
    {
      id: 'stop-all',
      group: 'Actions',
      label: 'Stop all agents',
      icon: <CircleStop aria-hidden />,
      shortcut: ['Ctrl', 'Shift', '.'],
      keywords: ['kill', 'cancel', 'emergency'],
      onSelect: requestStopAll,
    },
    {
      id: 'toggle-mode',
      group: 'Actions',
      label: resolved.mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
      icon: resolved.mode === 'dark' ? <Sun aria-hidden /> : <Moon aria-hidden />,
      keywords: ['theme', 'appearance'],
      onSelect: () => setSettings({ mode: resolved.mode === 'dark' ? 'light' : 'dark' }),
    },
    ...NAV_GROUPS.flatMap((g) =>
      g.items.map<CommandItem>((item) => ({
        id: `go:${item.to}`,
        group: 'Go to',
        label: item.label,
        icon: createElement(item.icon, { 'aria-hidden': true }),
        keywords: ['open', 'page', g.label],
        onSelect: () => void navigate({ to: item.to }),
      })),
    ),
    ...SETTINGS_PAGES.map<CommandItem>((p) => ({
      id: `settings:${p.to}`,
      group: 'Settings',
      label: `Settings › ${p.label}`,
      icon: <Settings aria-hidden />,
      keywords: ['preferences'],
      onSelect: () => void navigate({ to: p.to }),
    })),
    ...workflows.map<CommandItem>((w) => ({
      id: `run:${w.id}`,
      group: 'Run workflow',
      label: `Run “${w.name}”`,
      icon: <Play aria-hidden />,
      keywords: ['workflow', 'automation'],
      onSelect: () =>
        runWorkflow.mutate(w.id, {
          onSuccess: () => toast.success(`Started “${w.name}”`),
          onError: (e) => toast.error(`Could not start “${w.name}”`, { description: String(e) }),
        }),
    })),
    ...workspaces.map<CommandItem>((w) => ({
      id: `ws:${w.id}`,
      group: 'Workspaces',
      label: `Go to ${w.name}`,
      icon: <FolderOpen aria-hidden />,
      keywords: ['workspace', 'project', w.rootPath],
      onSelect: () => {
        setWorkspaceId(w.id);
        void navigate({ to: '/workspaces/$workspaceId', params: { workspaceId: w.id } });
      },
    })),
  ];

  return <CommandPalette open={open} onOpenChange={onOpenChange} items={items} />;
}
