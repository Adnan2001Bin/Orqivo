import { createFileRoute } from '@tanstack/react-router';
import { Bot } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/agents/')({
  staticData: { crumbs: [{ label: 'Agents' }] },
  component: AgentsPage,
});

function AgentsPage() {
  return (
    <PagePlaceholder
      icon={<Bot aria-hidden />}
      title="Agents"
      chunk="C07"
      description="Every agent in a dense table with status, runs and success rate."
    />
  );
}
