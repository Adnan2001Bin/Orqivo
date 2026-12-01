import { createFileRoute } from '@tanstack/react-router';
import { InboxPage } from '@/inbox/InboxPage';
import { validateInboxSearch } from '@/inbox/inbox-logic';

export const Route = createFileRoute('/_app/inbox/')({
  staticData: { crumbs: [{ label: 'Inbox' }] },
  validateSearch: validateInboxSearch,
  component: InboxIndex,
});

function InboxIndex() {
  const { filter } = Route.useSearch();
  return <InboxPage itemId={null} filter={filter ?? 'all'} />;
}
