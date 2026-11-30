import { createFileRoute } from '@tanstack/react-router';
import { SettingsPlaceholder } from '@/shell/settings';

export const Route = createFileRoute('/_app/settings/data')({
  staticData: { crumbs: [{ label: 'Settings', to: '/settings' }, { label: 'Data' }] },
  component: DataSettings,
});

function DataSettings() {
  return (
    <SettingsPlaceholder title="Data" chunk="C13" description="Local data, export and reset." />
  );
}
