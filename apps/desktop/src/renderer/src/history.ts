import {
  createBrowserHistory,
  createHashHistory,
  type RouterHistory,
} from '@tanstack/react-router';

/**
 * Packaged Electron loads the renderer from file://, where path URLs break on reload,
 * so it uses hash URLs (`#/agents`). The browser dev server uses normal paths (`/agents`).
 */
export function createAppHistory(protocol: string): RouterHistory {
  return protocol === 'file:' ? createHashHistory() : createBrowserHistory();
}
