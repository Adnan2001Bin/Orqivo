import { createFileRoute } from '@tanstack/react-router';
import { FolderOpen } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/workspaces/$workspaceId')({
  staticData: {
    crumbs: (p) => [{ label: 'Workspaces', to: '/workspaces' }, { label: p.workspaceId ?? '' }],
  },
  component: WorkspacePage,
});

function WorkspacePage() {
  const { workspaceId } = Route.useParams();
  return (
    <PagePlaceholder
      icon={<FolderOpen aria-hidden />}
      title="Workspace"
      status={workspaceId}
      chunk="C10"
      description="One workspace: folders, access, instructions and agents."
    />
  );
}
