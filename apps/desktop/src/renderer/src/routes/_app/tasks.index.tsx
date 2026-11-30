import { createFileRoute } from '@tanstack/react-router';
import { ListChecks } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/tasks/')({
  staticData: { crumbs: [{ label: 'Tasks' }] },
  component: TasksPage,
});

function TasksPage() {
  return (
    <PagePlaceholder
      icon={<ListChecks aria-hidden />}
      title="Tasks"
      chunk="C06"
      description="Every task across agents and workspaces, with filters."
    />
  );
}
