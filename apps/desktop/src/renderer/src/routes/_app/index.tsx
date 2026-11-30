import { PageHeader } from '@orqivo/ui';
import { createFileRoute } from '@tanstack/react-router';
import { House } from 'lucide-react';
import { useApprovals } from '@/client';
import {
  ActiveAgents,
  Composer,
  KpiRow,
  LiveActivity,
  NeedsYou,
  QuickTiles,
  useHomeData,
} from '@/home/HomeSections';
import { useNow } from '@/tasks/parts';
import { greeting, homeKpis, statusLine } from '@/tasks/task-logic';

export const Route = createFileRoute('/_app/')({
  staticData: { crumbs: [{ label: 'Home' }] },
  component: HomePage,
});

/** Control center: ask an agent, see what's running, step in where you're needed. */
function HomePage() {
  const { tasks, loading, agents, agentName } = useHomeData();
  const approvals = useApprovals({ status: 'pending' });
  const now = useNow(60_000);
  const kpis = homeKpis(tasks, approvals.data ?? [], now);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={<House aria-hidden />}
        title="Home"
        live={kpis.running.length > 0}
        status={
          loading
            ? 'Loading…'
            : `${greeting(now)} · ${statusLine(kpis.running.length, kpis.needsYou.length, now)}`
        }
      />
      <Composer />
      <QuickTiles />
      <KpiRow kpis={kpis} agentName={agentName} />
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <ActiveAgents tasks={tasks} agents={agents} loading={loading} />
        <div className="flex min-w-0 flex-col gap-4">
          <NeedsYou tasks={tasks} agentName={agentName} />
          <LiveActivity tasks={tasks} agentName={agentName} />
        </div>
      </div>
    </div>
  );
}
