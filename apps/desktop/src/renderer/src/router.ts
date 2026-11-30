import { createMemoryHistory, createRouter } from '@tanstack/react-router';
import { createAppHistory } from './history';
import { routeTree } from './routeTree.gen';
import { NotFound, PageSkeleton, RouteError } from './shell/states';

/** `initialPath` (tests) uses in-memory history; the app uses browser/hash history. */
export function createAppRouter(initialPath?: string) {
  return createRouter({
    routeTree,
    history: initialPath
      ? createMemoryHistory({ initialEntries: [initialPath] })
      : createAppHistory(window.location.protocol),
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: NotFound,
    defaultPendingComponent: PageSkeleton,
    defaultPreload: 'intent',
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
