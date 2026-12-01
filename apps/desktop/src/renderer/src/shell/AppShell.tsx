import { Outlet, useMatches } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { AttentionAlerts } from './attention-alerts';
import { CommandMenu } from './CommandMenu';
import { NewTaskProvider, useNewTask } from './new-task';
import { Sidebar } from './Sidebar';
import { useSidebarCollapse } from './sidebar-state';
import { StatusBar } from './StatusBar';
import { StopAllProvider, useStopAllAction } from './stop-all';
import { TopBar } from './TopBar';

export type ShellShortcut = 'palette' | 'stop-all' | 'new-task' | 'toggle-sidebar' | null;

/** Global shortcuts: Ctrl/⌘ K palette, Ctrl/⌘ Shift . Stop all, Ctrl/⌘ N new task, Ctrl/⌘ B sidebar. */
export function shortcutFor(
  e: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>,
): ShellShortcut {
  const mod = e.ctrlKey || e.metaKey;
  if (!mod || e.altKey) return null;
  // `code` is layout-independent; Shift+. reports key '>' on US layouts.
  if (e.shiftKey && (e.code === 'Period' || e.key === '.' || e.key === '>')) return 'stop-all';
  if (!e.shiftKey && e.key.toLowerCase() === 'k') return 'palette';
  if (!e.shiftKey && e.key.toLowerCase() === 'n') return 'new-task';
  if (!e.shiftKey && e.key.toLowerCase() === 'b') return 'toggle-sidebar';
  return null;
}

function ShellFrame() {
  const matches = useMatches();
  const { rail, toggle: toggleSidebar } = useSidebarCollapse(
    matches.some((m) => m.staticData.collapseNav),
  );
  const fullBleed = matches.at(-1)?.staticData.fullBleed ?? false;
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { requestStopAll } = useStopAllAction();
  const { openNewTask } = useNewTask();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = shortcutFor(e);
      if (!action) return;
      e.preventDefault();
      if (action === 'palette') setPaletteOpen((o) => !o);
      else if (action === 'stop-all') requestStopAll();
      else if (action === 'toggle-sidebar') toggleSidebar();
      else openNewTask();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestStopAll, openNewTask, toggleSidebar]);

  return (
    <div className="flex h-screen min-h-0 bg-bg text-ink">
      <Sidebar rail={rail} onSearch={() => setPaletteOpen(true)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar sidebarCollapsed={rail} onToggleSidebar={toggleSidebar} />
        {fullBleed ? (
          <main id="main" className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <Outlet />
          </main>
        ) : (
          <main id="main" className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[1400px] p-6">
              <Outlet />
            </div>
          </main>
        )}
        <StatusBar />
      </div>
      <CommandMenu open={paletteOpen} onOpenChange={setPaletteOpen} />
      <AttentionAlerts />
    </div>
  );
}

/** The frame every page lives in (wireframe wf-shell). */
export function AppShell() {
  return (
    <StopAllProvider>
      <NewTaskProvider>
        <ShellFrame />
      </NewTaskProvider>
    </StopAllProvider>
  );
}
