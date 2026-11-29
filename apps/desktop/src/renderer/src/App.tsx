import { ThemeProvider, Toaster, TooltipProvider, useTheme } from '@orqivo/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useState } from 'react';
import { ClientProvider, createAppClient, type AppClient } from './client';
import { createAppRouter } from './router';

// Development builds only: the constant folds to `null` in production, so the panel isn't bundled.
const DevPanel = import.meta.env.DEV ? lazy(() => import('./dev/DevPanel')) : null;

export function App({ appClient }: { appClient?: AppClient }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } } }),
  );
  const [router] = useState(() => createAppRouter());
  const [{ client, controls, startScenario }] = useState(() => appClient ?? createAppClient());

  // `?scenario=s1` (dev/E2E): start it once the app is on screen.
  useEffect(() => {
    if (startScenario && controls) controls.runScenario(startScenario);
  }, [startScenario, controls]);

  return (
    <ThemeProvider>
      <TooltipProvider delayDuration={300}>
        <QueryClientProvider client={queryClient}>
          <ClientProvider client={client} controls={controls}>
            <RouterProvider router={router} />
            <ThemedToaster />
            {DevPanel ? (
              <Suspense fallback={null}>
                <DevPanel />
              </Suspense>
            ) : null}
          </ClientProvider>
        </QueryClientProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}

function ThemedToaster() {
  const { resolved } = useTheme();
  return <Toaster mode={resolved.mode} />;
}
