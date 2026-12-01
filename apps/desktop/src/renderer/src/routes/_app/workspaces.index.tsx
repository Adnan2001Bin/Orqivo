import { Button, EmptyState, PageHeader, Skeleton } from '@orqivo/ui';
import { createFileRoute } from '@tanstack/react-router';
import { FolderOpen, FolderPlus } from 'lucide-react';
import { useWorkspaces } from '@/client';
import { PagePlaceholder } from '@/shell/states';
import { AddFolderDialog } from '@/workspaces/AddFolderDialog';

export const Route = createFileRoute('/_app/workspaces/')({
  staticData: { crumbs: [{ label: 'Workspaces' }] },
  component: WorkspacesPage,
});

function WorkspacesPage() {
  const workspaces = useWorkspaces();
  if (workspaces.isPending) return <Skeleton className="h-40" />;
  if (workspaces.data?.length === 0)
    return (
      <div className="flex flex-col gap-5">
        <PageHeader icon={<FolderOpen aria-hidden />} title="Workspaces" />
        <EmptyState
          icon={<FolderOpen aria-hidden />}
          title="No workspaces yet"
          description="A workspace is a folder on this computer that your agents may read (and, if you allow it, change)."
          actions={
            <AddFolderDialog
              trigger={(open) => (
                <Button variant="primary" onClick={open}>
                  <FolderPlus aria-hidden />
                  Add folder
                </Button>
              )}
            />
          }
        />
      </div>
    );
  return (
    <PagePlaceholder
      icon={<FolderOpen aria-hidden />}
      title="Workspaces"
      chunk="C10"
      description="Project folders your agents can work in, with folder access."
    />
  );
}
