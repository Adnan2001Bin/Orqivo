import { createFileRoute, Outlet } from '@tanstack/react-router';

// /dev/ui and /dev/mock: developer pages, full screen without the app shell.
export const Route = createFileRoute('/dev')({
  component: DevLayout,
});

function DevLayout() {
  return (
    <main className="min-h-screen">
      <Outlet />
    </main>
  );
}
