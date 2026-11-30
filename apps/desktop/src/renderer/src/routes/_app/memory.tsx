import { createFileRoute } from '@tanstack/react-router';
import { Brain } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/memory')({
  staticData: { crumbs: [{ label: 'Memory' }] },
  component: MemoryPage,
});

function MemoryPage() {
  return (
    <PagePlaceholder
      icon={<Brain aria-hidden />}
      title="Memory"
      chunk="C10"
      description="What your agents remember, per workspace and agent."
    />
  );
}
