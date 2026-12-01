import { createFileRoute } from '@tanstack/react-router';
import { isGoal, type StepId } from '@/onboarding/onboarding-logic';
import { OnboardingPage, type OnboardingSearch } from '@/onboarding/OnboardingPage';

// First-run flow, full screen without the shell (wf-onboarding · Template-first).
export const Route = createFileRoute('/onboarding')({
  validateSearch: (s: Record<string, unknown>): OnboardingSearch => {
    const step = Number(s.step);
    return {
      step: step >= 1 && step <= 4 ? (step as StepId) : undefined,
      goal: isGoal(s.goal) ? s.goal : undefined,
      ws: typeof s.ws === 'string' && s.ws ? s.ws : undefined,
    };
  },
  component: OnboardingRoute,
});

function OnboardingRoute() {
  return <OnboardingPage search={Route.useSearch()} />;
}
