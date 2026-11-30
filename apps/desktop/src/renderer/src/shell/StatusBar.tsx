import { useAgents, useEntitlements, useRuntimeStatus, useSettings, useWorkspaces } from '@/client';
import { useShellCounts } from './live-counts';

export function StatusBar() {
  const { running, waiting, activeTask } = useShellCounts();
  const { data: agents = [] } = useAgents();
  const { data: workspaces = [] } = useWorkspaces();
  const runtime = useRuntimeStatus().data;
  const mode = useSettings().data?.connection.mode;
  const plan = useEntitlements().data?.plan;

  const active = activeTask
    ? [
        agents.find((a) => a.id === activeTask.agentId)?.name ?? activeTask.agentId,
        workspaces.find((w) => w.id === activeTask.workspaceId)?.name ?? activeTask.workspaceId,
      ].join(' · ')
    : null;
  const via =
    mode === 'claude_code_signin'
      ? 'signed in'
      : mode === 'cloud_provider'
        ? 'cloud provider'
        : 'API key';

  return (
    <footer
      aria-label="Status bar"
      className="flex h-7 flex-none items-center gap-4 overflow-hidden border-t border-line bg-chrome px-3 font-mono text-[11px] text-ink-2"
    >
      <span className="flex items-center gap-1.5 text-ok-ink">
        <span aria-hidden className="size-1.5 rounded-full bg-ok" />
        {running} running
      </span>
      <span className="flex items-center gap-1.5 text-warn-ink">
        <span aria-hidden className="size-1.5 rounded-full bg-warn" />
        {waiting} need you
      </span>
      {active ? <span className="truncate">Active: {active}</span> : null}
      <span className="flex-1" />
      <span className="truncate">
        {runtime?.version ? `Claude Code ${runtime.version}` : 'Claude Code'} · {via}
      </span>
      <span className="flex-none">
        Orqivo v{__APP_VERSION__}
        {plan === 'free_beta' ? ' · Free beta' : ''}
      </span>
    </footer>
  );
}
