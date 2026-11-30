import { Button, EmptyState } from '@orqivo/ui';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Bot } from 'lucide-react';
import { useAgent } from '@/client';
import { AgentBuilder, parseTab, type BuilderTab } from '@/agents/AgentBuilder';
import { PageSkeleton } from '@/shell/states';

export const Route = createFileRoute('/_app/agents/$agentId')({
  staticData: { crumbs: (p) => [{ label: 'Agents', to: '/agents' }, { label: p.agentId ?? '' }] },
  validateSearch: (s: Record<string, unknown>): { tab?: BuilderTab } => ({ tab: parseTab(s.tab) }),
  component: EditAgentPage,
});

function EditAgentPage() {
  const { agentId } = Route.useParams();
  const { tab = 'profile' } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const agent = useAgent(agentId);

  if (agent.isPending) return <PageSkeleton />;
  if (!agent.data)
    return (
      <EmptyState
        icon={<Bot aria-hidden />}
        title="Agent not found"
        description={`There is no agent “${agentId}”. It may have been deleted.`}
        actions={
          <Button variant="primary" asChild>
            <Link to="/agents">All agents</Link>
          </Button>
        }
      />
    );
  return (
    <AgentBuilder
      agent={agent.data}
      tab={tab}
      onTabChange={(t) => void navigate({ search: { tab: t }, replace: true })}
    />
  );
}
