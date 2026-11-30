import { createFileRoute } from '@tanstack/react-router';
import { Bot } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/agents/$agentId')({
  staticData: { crumbs: (p) => [{ label: 'Agents', to: '/agents' }, { label: p.agentId ?? '' }] },
  component: EditagentPage,
});

function EditagentPage() {
  const { agentId } = Route.useParams();
  return (
    <PagePlaceholder
      icon={<Bot aria-hidden />}
      title="Edit agent"
      status={agentId}
      chunk="C07"
      description="The agent builder for an existing agent."
    />
  );
}
