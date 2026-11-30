import { createFileRoute } from '@tanstack/react-router';
import { Bot } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/agents/new')({
  staticData: { crumbs: [{ label: 'Agents', to: '/agents' }, { label: 'New agent' }] },
  component: NewagentPage,
});

function NewagentPage() {
  return (
    <PagePlaceholder
      icon={<Bot aria-hidden />}
      title="New agent"
      chunk="C07"
      description="The agent builder: role, workspace, tools and permission level."
    />
  );
}
