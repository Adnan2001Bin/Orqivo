import { createFileRoute } from '@tanstack/react-router';
import { InboxPage } from '@/inbox/InboxPage';
import { validateInboxSearch } from '@/inbox/inbox-logic';

export const Route = createFileRoute('/_app/inbox/$itemId')({
  staticData: { crumbs: (p) => [{ label: 'Inbox', to: '/inbox' }, { label: p.itemId ?? '' }] },
  validateSearch: validateInboxSearch,
  component: InboxItemRoute,
});

function InboxItemRoute() {
  const { itemId } = Route.useParams();
  const { filter } = Route.useSearch();
  return <InboxPage itemId={itemId} filter={filter ?? 'all'} />;
}
