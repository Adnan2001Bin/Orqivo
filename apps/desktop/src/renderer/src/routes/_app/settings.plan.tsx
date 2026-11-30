import { createFileRoute } from '@tanstack/react-router';
import { SettingsPlaceholder } from '@/shell/settings';

export const Route = createFileRoute('/_app/settings/plan')({
  staticData: { crumbs: [{ label: 'Settings', to: '/settings' }, { label: 'Plan' }] },
  component: PlanSettings,
});

function PlanSettings() {
  return (
    <SettingsPlaceholder
      title="Plan"
      chunk="C13"
      description="Free beta · Founding member: everything unlocked."
    />
  );
}
