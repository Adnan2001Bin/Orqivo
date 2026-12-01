import { ThemeProvider, Toaster, TooltipProvider, useTheme } from '@orqivo/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ClientProvider, createAppClient, type AppClient } from './client';
import { createAppRouter } from './router';
import { AppErrorBoundary } from './shell/states';
import { createClientThemeStore, ThemeSync } from './shell/theme-sync';
import { WorkspaceScopeProvider } from './shell/workspace-scope';

// Development builds only: the constant folds to `null` in production, so the panel isn't bundled.
const DevPanel = import.meta.env.DEV ? lazy(() => import('./dev/DevPanel')) : null;

export function App({ appClient, initialPath }: { appClient?: AppClient; initialPath?: string }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } } }),
  );
  const [router] = useState(() => createAppRouter(initialPath));
  const [{ client, controls, startScenario }] = useState(() => appClient ?? createAppClient());
  const [themeStore] = useState(() => createClientThemeStore(client));
  const [hadLocalTheme] = useState(() => themeStore.load() !== null);

  // `?scenario=s1` (dev/E2E): start it once the app is on screen. The ref keeps StrictMode's
  // double effect run (dev) from starting the scenario twice.
  const started = useRef(false);
  useEffect(() => {
    if (!startScenario || !controls || started.current) return;
    started.current = true;
    controls.runScenario(startScenario);
  }, [startScenario, controls]);

  return (
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ClientProvider client={client} controls={controls}>
          <ThemeProvider store={themeStore}>
            <ThemeSync hadLocalTheme={hadLocalTheme} />
            <TooltipProvider delayDuration={300}>
              <WorkspaceScopeProvider>
                <RouterProvider router={router} />
              </WorkspaceScopeProvider>
              <ThemedToaster />
              {DevPanel ? (
                <Suspense fallback={null}>
                  <DevPanel />
                </Suspense>
              ) : null}
            </TooltipProvider>
          </ThemeProvider>
        </ClientProvider>
      </QueryClientProvider>
    </AppErrorBoundary>
  );
}

function ThemedToaster() {
  const { resolved } = useTheme();
  return <Toaster mode={resolved.mode} />;
}
