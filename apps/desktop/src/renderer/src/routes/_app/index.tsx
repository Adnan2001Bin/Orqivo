import { createFileRoute } from '@tanstack/react-router';
import { House } from 'lucide-react';
import { PagePlaceholder } from '@/shell/states';

export const Route = createFileRoute('/_app/')({
  staticData: { crumbs: [{ label: 'Home' }] },
  component: HomePage,
});

function HomePage() {
  return (
    <PagePlaceholder
      icon={<House aria-hidden />}
      title="Home"
      chunk="C06"
      description="Your control center: composer, live agents and what needs you."
    />
  );
}
