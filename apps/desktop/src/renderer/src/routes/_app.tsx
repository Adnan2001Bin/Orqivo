import { createFileRoute, Navigate } from '@tanstack/react-router';
import { useSettings } from '@/client';
import { AppShell } from '@/shell/AppShell';

// Pathless layout: every app page renders inside the shell (sidebar, top bar, status bar).
// Onboarding and the /dev pages sit outside it.
export const Route = createFileRoute('/_app')({
  component: AppGate,
});

/** Until first-run setup is done, every app page sends the user to onboarding. */
function AppGate() {
  const settings = useSettings();
  if (settings.data && !settings.data.onboarding.completedAt)
    return <Navigate to="/onboarding" replace />;
  return <AppShell />;
}
