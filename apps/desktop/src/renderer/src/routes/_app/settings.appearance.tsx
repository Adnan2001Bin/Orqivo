import { createFileRoute } from '@tanstack/react-router';
import { AppearanceSettings } from '@/shell/settings';

export const Route = createFileRoute('/_app/settings/appearance')({
  staticData: { crumbs: [{ label: 'Settings', to: '/settings' }, { label: 'Appearance' }] },
  component: AppearanceSettings,
});
