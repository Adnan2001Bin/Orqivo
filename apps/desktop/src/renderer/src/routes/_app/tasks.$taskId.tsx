import { createFileRoute } from '@tanstack/react-router';
import { MessagesSquare } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/tasks/$taskId')({
  staticData: {
    crumbs: (p) => [{ label: 'Tasks', to: '/tasks' }, { label: p.taskId ?? '' }],
    collapseNav: true,
  },
  component: SessionPage,
});

function SessionPage() {
  const { taskId } = Route.useParams();
  return (
    <PagePlaceholder
      icon={<MessagesSquare aria-hidden />}
      title="Session"
      status={taskId}
      chunk="C08"
      description="The live agent session: stream, tools, approvals and changed files."
    />
  );
}
