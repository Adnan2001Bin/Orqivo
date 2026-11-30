import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

const KEY = 'orqivo.workspaceScope';

interface WorkspaceScope {
  /** null = All workspaces. */
  workspaceId: string | null;
  setWorkspaceId: (id: string | null) => void;
}

const Ctx = createContext<WorkspaceScope | null>(null);

function load(): string | null {
  try {
    return globalThis.localStorage?.getItem(KEY) ?? null;
  } catch {
    return null;
  }
}

/** The sidebar's workspace switcher: scopes Home, Tasks and Memory to one project (or all). */
export function WorkspaceScopeProvider({ children }: { children: ReactNode }) {
  const [workspaceId, setState] = useState<string | null>(load);
  const setWorkspaceId = useCallback((id: string | null) => {
    setState(id);
    try {
      if (id) globalThis.localStorage?.setItem(KEY, id);
      else globalThis.localStorage?.removeItem(KEY);
    } catch {
      // blocked storage: the choice lasts for this session
    }
  }, []);
  const value = useMemo(() => ({ workspaceId, setWorkspaceId }), [workspaceId, setWorkspaceId]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWorkspaceScope(): WorkspaceScope {
  const v = useContext(Ctx);
  if (!v) throw new Error('useWorkspaceScope must be used inside <WorkspaceScopeProvider>');
  return v;
}
