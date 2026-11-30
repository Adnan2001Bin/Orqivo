import { useCallback, useEffect, useState } from 'react';

export const SIDEBAR_KEY = 'orqivo.sidebarCollapsed';

function loadCollapsed(): boolean {
  try {
    return globalThis.localStorage?.getItem(SIDEBAR_KEY) === '1';
  } catch {
    return false;
  }
}

/** Whether the sidebar shows as the icon rail. */
export function railState(
  routeCollapses: boolean,
  collapsedPref: boolean,
  expandedHere: boolean,
): boolean {
  return routeCollapses ? !expandedHere : collapsedPref;
}

/**
 * Sidebar collapse: the user's choice is remembered (localStorage). Editor pages (Session,
 * Workflow editor) start as the rail anyway; toggling there expands it for that visit only.
 */
export function useSidebarCollapse(routeCollapses: boolean) {
  const [collapsedPref, setPref] = useState(loadCollapsed);
  const [expandedHere, setExpandedHere] = useState(false);

  // leaving an editor page forgets the one-visit expand
  useEffect(() => {
    if (!routeCollapses) setExpandedHere(false);
  }, [routeCollapses]);

  const toggle = useCallback(() => {
    if (routeCollapses) {
      setExpandedHere((v) => !v);
      return;
    }
    setPref((v) => {
      const next = !v;
      try {
        globalThis.localStorage?.setItem(SIDEBAR_KEY, next ? '1' : '0');
      } catch {
        // blocked storage: the choice lasts for this session
      }
      return next;
    });
  }, [routeCollapses]);

  return { rail: railState(routeCollapses, collapsedPref, expandedHere), toggle };
}
