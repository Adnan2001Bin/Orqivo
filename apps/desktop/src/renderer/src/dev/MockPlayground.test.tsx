// @vitest-environment jsdom
// C03 Done-when: the dev panel runs S1 end to end on a test page; Reset restores seed data.
import { MockClient, memoryStorage } from '@orqivo/mock';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../App';

describe('dev panel + /dev/mock', () => {
  it('runs S1 end to end (question → approve → completed) and Reset restores the seed', async () => {
    window.history.pushState({}, '', '/dev/mock');
    const client = new MockClient({ latency: 0, speed: 'instant', storage: memoryStorage() });
    render(<App appClient={{ client, controls: client.controls, startScenario: null }} />);
    const user = userEvent.setup();

    const tasks = await screen.findByRole('list', { name: 'Tasks' });
    expect(await within(tasks).findByText('T-142')).toBeTruthy();

    // the panel is lazy-loaded (dev builds only): let it load, then open it with the shortcut
    await act(async () => {
      await import('./DevPanel');
    });
    await user.keyboard('{Control>}{Shift>}D{/Shift}{/Control}');
    const panel = await screen.findByRole('complementary', { name: 'Dev panel' });
    await user.click(within(panel).getByRole('button', { name: /S1 · Analyze furniture project/ }));

    // the new task is listed first and shown; it asks a question
    const question = await screen.findByRole('group', { name: 'Question' }, { timeout: 5000 });
    expect(within(tasks).getByText('T-143')).toBeTruthy();
    await user.click(within(question).getByRole('button', { name: 'Checkout first' }));

    // then it asks to edit files
    const approval = await screen.findByRole('group', { name: 'Approval' }, { timeout: 5000 });
    expect(within(approval).getByText(/Edit 2 files in \/src/)).toBeTruthy();
    await user.click(within(approval).getByRole('button', { name: 'Approve' }));

    // and finishes with a report and 3 changed files
    const detail = screen.getByRole('generic', { name: 'Task T-143' });
    await waitFor(() => expect(within(detail).getByText('Completed')).toBeTruthy(), {
      timeout: 5000,
    });
    expect(within(detail).getByLabelText('Result').textContent).toMatch(
      /Five most important improvements/,
    );
    expect(
      within(within(detail).getByRole('list', { name: 'Changed files' })).getAllByRole('listitem'),
    ).toHaveLength(3);

    // Reset (with confirmation) brings back the seed: T-143 is gone
    await user.click(within(panel).getByRole('button', { name: /Reset data/ }));
    await user.click(await screen.findByRole('button', { name: 'Reset' }));
    await waitFor(() =>
      expect(within(screen.getByRole('list', { name: 'Tasks' })).queryByText('T-143')).toBeNull(),
    );
    expect(within(screen.getByRole('list', { name: 'Tasks' })).getByText('T-142')).toBeTruthy();
  }, 20_000);
});
