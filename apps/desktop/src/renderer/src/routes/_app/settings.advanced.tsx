import { createFileRoute } from '@tanstack/react-router';
import { SettingsPlaceholder } from '@/shell/settings';

export const Route = createFileRoute('/_app/settings/advanced')({
  staticData: { crumbs: [{ label: 'Settings', to: '/settings' }, { label: 'Advanced' }] },
  component: AdvancedSettings,
});

function AdvancedSettings() {
  return (
    <SettingsPlaceholder
      title="Advanced"
      chunk="C13"
      description="Limits, models and developer options."
    />
  );
}
