import { createFileRoute } from '@tanstack/react-router';
import { Activity } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/monitoring')({
  staticData: { crumbs: [{ label: 'Monitoring' }] },
  component: MonitoringPage,
});

function MonitoringPage() {
  return (
    <PagePlaceholder
      icon={<Activity aria-hidden />}
      title="Monitoring"
      chunk="C13"
      description="Runs, success rate, usage and activity over time."
    />
  );
}
