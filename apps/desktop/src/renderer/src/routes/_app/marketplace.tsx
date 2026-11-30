import { createFileRoute } from '@tanstack/react-router';
import { Store } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/marketplace')({
  staticData: { crumbs: [{ label: 'Marketplace' }] },
  component: MarketplacePage,
});

function MarketplacePage() {
  return (
    <PagePlaceholder
      icon={<Store aria-hidden />}
      title="Marketplace"
      chunk="C11"
      description="Ready-made agent teams and workflow templates."
    />
  );
}
