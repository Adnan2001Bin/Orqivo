import { createFileRoute } from '@tanstack/react-router';
import { SettingsPlaceholder } from '@/shell/settings';

export const Route = createFileRoute('/_app/settings/claude')({
  staticData: { crumbs: [{ label: 'Settings', to: '/settings' }, { label: 'Claude connection' }] },
  component: ClaudeconnectionSettings,
});

function ClaudeconnectionSettings() {
  return (
    <SettingsPlaceholder
      title="Claude connection"
      chunk="C13"
      description="Runtime health and how Orqivo connects to your own Claude."
    />
  );
}
