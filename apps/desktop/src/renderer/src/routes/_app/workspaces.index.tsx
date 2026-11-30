import { createFileRoute } from '@tanstack/react-router';
import { FolderOpen } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/workspaces/')({
  staticData: { crumbs: [{ label: 'Workspaces' }] },
  component: WorkspacesPage,
});

function WorkspacesPage() {
  return (
    <PagePlaceholder
      icon={<FolderOpen aria-hidden />}
      title="Workspaces"
      chunk="C10"
      description="Project folders your agents can work in, with folder access."
    />
  );
}
