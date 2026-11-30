import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { AgentBuilder, parseTab, type BuilderTab } from '@/agents/AgentBuilder';

export const Route = createFileRoute('/_app/agents/new')({
  staticData: { crumbs: [{ label: 'Agents', to: '/agents' }, { label: 'New agent' }] },
  validateSearch: (s: Record<string, unknown>): { tab?: BuilderTab } => ({ tab: parseTab(s.tab) }),
  component: NewAgentPage,
});

function NewAgentPage() {
  const { tab = 'profile' } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  return (
    <AgentBuilder
      tab={tab}
      onTabChange={(t) => void navigate({ search: { tab: t }, replace: true })}
    />
  );
}
