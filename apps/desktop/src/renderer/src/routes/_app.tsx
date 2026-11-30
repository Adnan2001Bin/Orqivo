import { createFileRoute } from '@tanstack/react-router';
import { AppShell } from '@/shell/AppShell';

// Pathless layout: every app page renders inside the shell (sidebar, top bar, status bar).
// Onboarding and the /dev pages sit outside it.
export const Route = createFileRoute('/_app')({
  component: AppShell,
});
