// @vitest-environment jsdom
// C06: Home (composer, live feed) and Tasks (grouped list, detail drawer, retry) on the mock.
import { MockClient, VirtualClock, memoryStorage } from '@orqivo/mock';
import { act, configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

// whole-app renders: give async queries headroom when the machine is busy (turbo runs packages in parallel)
configure({ asyncUtilTimeout: 3000 });

const T0 = Date.parse('2026-11-30T10:00:00.000Z');

function setup(path = '/') {
  const clock = new VirtualClock(T0);
  const client = new MockClient({ clock, latency: 0, storage: memoryStorage() });
  render(
    <App
      initialPath={path}
      appClient={{ client, controls: client.controls, startScenario: null }}
    />,
  );
  /** Move the mock's virtual time forward (scenarios progress on it). */
  const advance = async (ms: number) => {
    await act(async () => {
      clock.advanceBy(ms);
      await new Promise((r) => setTimeout(r, 0));
    });
  };
  return { client, clock, controls: client.controls, advance };
}

const pageTitle = (name: string | RegExp) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 3000 });

beforeEach(() => {
  localStorage.clear();
});

describe('Home', () => {
  it('shows the control center: status line, tiles, KPIs, active agents, needs you', async () => {
    setup('/');
    await pageTitle('Home');
    await waitFor(() => expect(screen.getByText(/agents? running · \d+ needs? you/)).toBeTruthy());
    const quick = screen.getByRole('navigation', { name: 'Quick create' });
    expect(
      within(quick)
        .getByRole('link', { name: /New agent/ })
        .getAttribute('href'),
    ).toBe('/agents/new');
    const kpis = screen.getByRole('region', { name: 'Headline numbers' });
    expect(
      within(kpis)
        .getByRole('link', { name: /^Running: 1\./ })
        .getAttribute('href'),
    ).toBe('/tasks?status=running');
    const table = await screen.findByRole('table', { name: 'Active agents' });
    // seed: Tester runs T-140 → Stop; T-142 waits for approval → Open
    expect(within(table).getByRole('button', { name: 'Stop T-140' })).toBeTruthy();
    expect(within(table).getByRole('link', { name: 'Open T-142' })).toBeTruthy();
    const needs = await screen.findByRole('list', { name: 'Needs you' });
    expect(within(needs).getAllByRole('link', { name: 'Review' }).length).toBeGreaterThan(0);
  });

  it('F05 (Home part): Enter in the composer creates a task and opens its streaming session', async () => {
    const user = userEvent.setup();
    const { advance } = setup('/');
    await pageTitle('Home');
    const box = screen.getByRole('textbox', { name: 'What should your agent do?' });
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Agent' }).textContent).not.toBe('Agent'),
    );
    await user.type(box, 'Summarize the checkout flow{Enter}');

    // the header shows the id first and the title once the task has loaded
    await pageTitle(/T-143 · Summarize the checkout flow/i);
    const log = await screen.findByRole('list', { name: 'Session events' });
    await waitFor(() => expect(log.textContent).toMatch(/You: Summarize the checkout flow/));
    await advance(15_000);
    await waitFor(() => expect(log.textContent).toMatch(/▸ Glob/));
  });

  it('Shift+Enter adds a line instead of running', async () => {
    const user = userEvent.setup();
    setup('/');
    await pageTitle('Home');
    const box = screen.getByRole<HTMLTextAreaElement>('textbox', {
      name: 'What should your agent do?',
    });
    await user.type(box, 'one{Shift>}{Enter}{/Shift}two');
    expect(box.value).toBe('one\ntwo');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Home');
  });

  it('the live feed updates while S2 runs', async () => {
    const { controls, advance } = setup('/');
    await pageTitle('Home');
    const feed = await screen.findByRole('list', { name: 'Live activity' });
    const liveItems = () => feed.querySelectorAll('[data-live]').length;
    expect(liveItems()).toBe(0);
    act(() => {
      controls.runScenario('s2');
    });
    await advance(20_000);
    await waitFor(() => expect(liveItems()).toBeGreaterThan(0));
    expect(feed.textContent).toMatch(/Tester/);
  });
});

describe('Tasks', () => {
  it('groups tasks by status and filters by group', async () => {
    const user = userEvent.setup();
    setup('/tasks');
    await pageTitle('Tasks');
    for (const g of ['Running', 'Needs you', 'Queued', 'Failed', 'Done'])
      expect(await screen.findByRole('region', { name: new RegExp(`^${g}`) })).toBeTruthy();
    const failed = screen.getByRole('region', { name: /^Failed/ });
    expect(
      within(failed).getByRole('button', { name: /T-138 Sort Downloads folder/ }),
    ).toBeTruthy();

    await user.click(
      within(screen.getByRole('toolbar', { name: 'Task filters' })).getByRole('button', {
        name: /^Failed/,
      }),
    );
    await waitFor(() => expect(screen.queryByRole('region', { name: /^Running/ })).toBeNull());
    expect(screen.getByRole('region', { name: /^Failed/ })).toBeTruthy();
  });

  it('F06: failed task → detail (why + fix) → grant access → Retry → Running → Completed', async () => {
    const user = userEvent.setup();
    // the drawer is modal: the page behind it is hidden from the accessibility tree
    const { advance } = setup('/tasks?task=T-138');
    const sheet = await screen.findByRole('dialog', { name: /T-138/ });
    const why = await within(sheet).findByRole('region', { name: 'Why it failed' });
    expect(why.textContent).toMatch(/read-only/);
    expect(within(sheet).getByRole('region', { name: 'Timeline' }).textContent).toMatch(
      /Blocked by policy/,
    );

    await user.click(within(why).getByRole('button', { name: 'Grant write access to Downloads' }));
    await within(why).findByText(/Write access to Downloads granted/);

    await user.click(within(sheet).getByRole('button', { name: 'Retry' }));
    const retried = await screen.findByRole('dialog', { name: /T-143/ });
    await waitFor(() =>
      expect(within(retried).getByText('Running', { selector: '[data-status]' })).toBeTruthy(),
    );
    await advance(30_000);
    await waitFor(() =>
      expect(within(retried).getByText('Completed', { selector: '[data-status]' })).toBeTruthy(),
    );
    expect(within(retried).getByRole('list', { name: 'Changed files' }).textContent).toMatch(
      /Downloads\/2026-11/,
    );
  });

  it('Retry without fixing fails again for the same reason', async () => {
    const user = userEvent.setup();
    const { advance } = setup('/tasks?task=T-138');
    const sheet = await screen.findByRole('dialog', { name: /T-138/ });
    await user.click(await within(sheet).findByRole('button', { name: 'Retry' }));
    const retried = await screen.findByRole('dialog', { name: /T-143/ });
    await advance(30_000);
    await within(retried).findByRole('region', { name: 'Why it failed' });
  });
});
