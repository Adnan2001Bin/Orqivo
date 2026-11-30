import { createFileRoute } from '@tanstack/react-router';
import { Inbox } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/inbox/$approvalId')({
  staticData: { crumbs: (p) => [{ label: 'Inbox', to: '/inbox' }, { label: p.approvalId ?? '' }] },
  component: ApprovalPage,
});

function ApprovalPage() {
  const { approvalId } = Route.useParams();
  return (
    <PagePlaceholder
      icon={<Inbox aria-hidden />}
      title="Approval"
      status={approvalId}
      chunk="C09"
      description="One approval request with its context and decision."
    />
  );
}
