import { createFileRoute } from '@tanstack/react-router';
import { Workflow } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/workflows/')({
  staticData: { crumbs: [{ label: 'Workflows' }] },
  component: WorkflowsPage,
});

function WorkflowsPage() {
  return (
    <PagePlaceholder
      icon={<Workflow aria-hidden />}
      title="Workflows"
      chunk="C12"
      description="Chains of agents, approvals and tools that run on a schedule."
    />
  );
}
