import { createRootRoute, Outlet } from '@tanstack/react-router';

// Each top-level layout brings its own <main>: the app shell (_app), onboarding, and /dev.
export const Route = createRootRoute({
  component: Outlet,
});
