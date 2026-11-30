import { createFileRoute } from '@tanstack/react-router';
import { Workflow } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/workflows/$workflowId')({
  staticData: {
    crumbs: (p) => [{ label: 'Workflows', to: '/workflows' }, { label: p.workflowId ?? '' }],
    collapseNav: true,
  },
  component: WorkfloweditorPage,
});

function WorkfloweditorPage() {
  const { workflowId } = Route.useParams();
  return (
    <PagePlaceholder
      icon={<Workflow aria-hidden />}
      title="Workflow editor"
      status={workflowId}
      chunk="C12"
      description="The workflow builder canvas and its runs."
    />
  );
}
