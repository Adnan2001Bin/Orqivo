import type { MockControls } from '@orqivo/mock';
import type { ClientEvent, EntityKind, OrqivoClient, TaskEvent } from '@orqivo/shared';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { keys } from './keys';

interface ClientContextValue {
  client: OrqivoClient;
  controls: MockControls | null;
}

const ClientContext = createContext<ClientContextValue | null>(null);

/**
 * Gives screens the OrqivoClient and keeps the TanStack Query cache live:
 * `changed` events invalidate that entity (batched per tick); `task.event`s are appended to the
 * task's event list in place, so streams render without refetching.
 * Must sit inside a QueryClientProvider.
 */
export function ClientProvider({
  client,
  controls = null,
  children,
}: {
  client: OrqivoClient;
  controls?: MockControls | null;
  children: ReactNode;
}) {
  const qc = useQueryClient();
  const pending = useRef(new Set<EntityKind>());
  const flushScheduled = useRef(false);

  useEffect(() => {
    const flush = () => {
      flushScheduled.current = false;
      const entities = [...pending.current];
      pending.current.clear();
      for (const entity of entities) void qc.invalidateQueries({ queryKey: [entity] });
    };
    const onEvent = (e: ClientEvent) => {
      if (e.type === 'changed') {
        pending.current.add(e.entity);
        if (!flushScheduled.current) {
          flushScheduled.current = true;
          setTimeout(flush, 0);
        }
        return;
      }
      appendTaskEvent(e.event);
    };
    const appendTaskEvent = (ev: TaskEvent) => {
      const key = keys.taskEvents(ev.taskId);
      const list = qc.getQueryData<TaskEvent[]>(key);
      const last = list?.at(-1)?.seq ?? 0;
      if (!list || ev.seq > last + 1) {
        // not loaded yet, or we missed some: refetch the whole list
        void qc.invalidateQueries({ queryKey: key });
      } else if (ev.seq === last + 1) {
        qc.setQueryData<TaskEvent[]>(key, [...list, ev]);
      }
    };
    return client.subscribe(onEvent);
  }, [client, qc]);

  return <ClientContext.Provider value={{ client, controls }}>{children}</ClientContext.Provider>;
}

export function useClient(): OrqivoClient {
  const ctx = useContext(ClientContext);
  if (!ctx) throw new Error('useClient must be used inside <ClientProvider>');
  return ctx.client;
}

/** Mock controls for dev tooling; null with a real backend or outside the provider. */
export function useMockControls(): MockControls | null {
  return useContext(ClientContext)?.controls ?? null;
}

/** Listen to every live client event (stream, approvals, changes) while mounted. */
export function useEventStream(listener: (e: ClientEvent) => void): void {
  const client = useClient();
  const ref = useRef(listener);
  useEffect(() => {
    ref.current = listener;
  });
  useEffect(() => client.subscribe((e) => ref.current(e)), [client]);
}

/**
 * The backend's “now”, re-read every `ms`: the mock's virtual clock in Phase 1 (so countdowns
 * follow 5× speed, Skip ahead and tests), the real clock with the Local Core.
 */
export function useBackendNow(ms = 1000): number {
  const controls = useMockControls();
  const read = () => controls?.clock.now() ?? Date.now();
  const [now, setNow] = useState(read);
  useEffect(() => {
    const tick = () => setNow(controls?.clock.now() ?? Date.now());
    tick();
    const id = setInterval(tick, ms);
    return () => clearInterval(id);
  }, [controls, ms]);
  return now;
}
