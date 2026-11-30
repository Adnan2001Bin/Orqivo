import { createFileRoute } from '@tanstack/react-router';
import { Inbox } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/inbox/')({
  staticData: { crumbs: [{ label: 'Inbox' }] },
  component: InboxPage,
});

function InboxPage() {
  return (
    <PagePlaceholder
      icon={<Inbox aria-hidden />}
      title="Inbox"
      chunk="C09"
      description="Approvals, questions and notifications in one place."
    />
  );
}
