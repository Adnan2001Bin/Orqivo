import { createFileRoute } from '@tanstack/react-router';
import { SettingsPlaceholder } from '@/shell/settings';

export const Route = createFileRoute('/_app/settings/account')({
  staticData: { crumbs: [{ label: 'Settings', to: '/settings' }, { label: 'Account' }] },
  component: AccountSettings,
});

function AccountSettings() {
  return (
    <SettingsPlaceholder
      title="Account"
      chunk="C13"
      description="Your profile and sign-in for Orqivo (never your Claude credentials)."
    />
  );
}
