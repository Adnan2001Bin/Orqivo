import { createFileRoute, Link } from '@tanstack/react-router';
import { Button, EmptyState } from '@orqivo/ui';
import { Sparkles } from 'lucide-react';

// First-run flow, full screen without the shell. Built in C05.
export const Route = createFileRoute('/onboarding')({
  component: OnboardingPage,
});

function OnboardingPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-bg p-6 text-ink">
      <div className="flex w-full max-w-lg flex-col gap-4">
        <h1 className="text-center font-display text-xl caps">Welcome to Orqivo</h1>
        <EmptyState
          icon={<Sparkles aria-hidden />}
          title="Onboarding is coming"
          description="Template-first setup: connect your Claude, pick a workspace and a starter team. This page is built in chunk C05."
          actions={
            <Button asChild variant="primary">
              <Link to="/">Go to Home</Link>
            </Button>
          }
        />
      </div>
    </main>
  );
}
