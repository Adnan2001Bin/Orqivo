import { createFileRoute } from '@tanstack/react-router';
import { SettingsPlaceholder } from '@/shell/settings';

export const Route = createFileRoute('/_app/settings/notifications')({
  staticData: { crumbs: [{ label: 'Settings', to: '/settings' }, { label: 'Notifications' }] },
  component: NotificationsSettings,
});

function NotificationsSettings() {
  return (
    <SettingsPlaceholder
      title="Notifications"
      chunk="C13"
      description="Desktop notifications and sounds."
    />
  );
}
