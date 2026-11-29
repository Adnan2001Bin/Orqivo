import { createRouter } from '@tanstack/react-router';
import { createAppHistory } from './history';
import { routeTree } from './routeTree.gen';

export function createAppRouter() {
  return createRouter({
    routeTree,
    history: createAppHistory(window.location.protocol),
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
