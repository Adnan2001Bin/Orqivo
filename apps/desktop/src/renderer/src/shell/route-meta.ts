// Per-route data the shell reads from the deepest match: breadcrumb and whether the sidebar
// collapses to an icon rail (Session and Workflow editor need the room).

import type { AppPath } from './nav';

export interface Crumb {
  label: string;
  /** Link target; the last crumb (current page) has none. */
  to?: AppPath;
}

export interface ShellMeta {
  crumbs?: Crumb[] | ((params: Record<string, string>) => Crumb[]);
  /** Collapse the sidebar to the icon rail on this page. */
  collapseNav?: boolean;
  /** Fill the whole content area (no padding, no page scroll): the page lays out its own panes. */
  fullBleed?: boolean;
}

declare module '@tanstack/react-router' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface StaticDataRouteOption extends ShellMeta {}
}

export function resolveCrumbs(
  meta: ShellMeta | undefined,
  params: Record<string, string>,
): Crumb[] {
  const c = meta?.crumbs;
  if (!c) return [];
  return typeof c === 'function' ? c(params) : c;
}
