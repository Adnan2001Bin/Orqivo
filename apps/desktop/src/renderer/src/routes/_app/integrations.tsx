import { createFileRoute } from '@tanstack/react-router';
import { Plug } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/integrations')({
  staticData: { crumbs: [{ label: 'Integrations' }] },
  component: IntegrationsPage,
});

function IntegrationsPage() {
  return (
    <PagePlaceholder
      icon={<Plug aria-hidden />}
      title="Integrations"
      chunk="C11"
      description="Connect GitHub, Slack and other tools your agents can use."
    />
  );
}
