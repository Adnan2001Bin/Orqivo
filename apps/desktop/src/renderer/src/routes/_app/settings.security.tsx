import { createFileRoute } from '@tanstack/react-router';
import { SettingsPlaceholder } from '@/shell/settings';

export const Route = createFileRoute('/_app/settings/security')({
  staticData: { crumbs: [{ label: 'Settings', to: '/settings' }, { label: 'Security' }] },
  component: SecuritySettings,
});

function SecuritySettings() {
  return (
    <SettingsPlaceholder
      title="Security"
      chunk="C13"
      description="Permissions, protected paths, command rules and the audit log."
    />
  );
}
