// @vitest-environment jsdom
import { MockClient, VirtualClock, memoryStorage } from '@orqivo/mock';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ClientProvider } from './ClientProvider';
import { useApprovals, useDecideApproval, useTask, useTaskEvents, useTasks } from './hooks';

const T0 = Date.parse('2026-11-30T10:00:00.000Z');

function setup() {
  const clock = new VirtualClock(T0);
  const client = new MockClient({ clock, latency: 0, storage: memoryStorage() });
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrap = (ui: ReactNode) => (
    <QueryClientProvider client={qc}>
      <ClientProvider client={client} controls={client.controls}>
        {ui}
      </ClientProvider>
    </QueryClientProvider>
  );
  return { clock, client, qc, wrap };
}

function TaskView({ id }: { id: string }) {
  const task = useTask(id);
  const events = useTaskEvents(id);
  return (
    <div>
      <p data-testid="status">{task.data?.status ?? 'loading'}</p>
      <p data-testid="events">{events.data?.length ?? 0}</p>
      <p data-testid="last">{events.data?.at(-1)?.type ?? ''}</p>
    </div>
  );
}

describe('client hooks', () => {
  it('lists tasks from the client', async () => {
    const { wrap } = setup();
    function List() {
      const tasks = useTasks({ status: ['failed'] });
      return (
        <ul>
          {tasks.data?.map((t) => (
            <li key={t.id}>{t.id}</li>
          ))}
        </ul>
      );
    }
    render(wrap(<List />));
    expect(await screen.findByText('T-138')).toBeTruthy();
  });

  it('stays live: streamed events append in place and status changes refetch', async () => {
    const { wrap, clock, client } = setup();
    const { taskId } = client.controls.runScenario('s3');
    render(wrap(<TaskView id={taskId!} />));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('running'));
    act(() => clock.advanceBy(60_000));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('failed'));
    await waitFor(() => expect(screen.getByTestId('last').textContent).toBe('status'));
    const all = await client.listTaskEvents(taskId!);
    expect(Number(screen.getByTestId('events').textContent)).toBe(all.length);
  });

  it('decide approval: the card leaves the pending list at once; a failure rolls it back', async () => {
    const { wrap, client } = setup();
    function Pending() {
      const pending = useApprovals({ status: 'pending' });
      const decide = useDecideApproval();
      return (
        <div>
          <ul aria-label="pending">
            {pending.data?.map((a) => (
              <li key={a.id}>{a.id}</li>
            ))}
          </ul>
          <button onClick={() => decide.mutate({ id: 'A-2', decision: { decision: 'approve' } })}>
            approve A-2
          </button>
          <p data-testid="error">{decide.error ? 'error' : ''}</p>
        </div>
      );
    }
    render(wrap(<Pending />));
    expect(await screen.findByText('A-2')).toBeTruthy();

    // decided elsewhere first, so this one will be rejected by the client → rollback
    await client.decideApproval('A-2', { decision: 'approve' });
    await userEvent.click(screen.getByRole('button', { name: 'approve A-2' }));
    await waitFor(() => expect(screen.getByTestId('error').textContent).toBe('error'));
    // the client's change event refetches the real list: A-2 is gone for good
    await waitFor(() => expect(screen.queryByText('A-2')).toBeNull());
    expect(screen.getByText('A-1')).toBeTruthy();
  });
});
