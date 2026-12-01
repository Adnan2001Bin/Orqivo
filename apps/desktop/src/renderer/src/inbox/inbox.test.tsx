// @vitest-environment jsdom
// C09: the unified Inbox on the mock. F11 (approve resumes the session; Always allow saves a rule),
// F12 (auto-deny after the timeout on the virtual clock), keyboard triage, questions answered from
// the Inbox, and the toast when an agent starts waiting.
import { MockClient, VirtualClock, memoryStorage } from '@orqivo/mock';
import { act, configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

configure({ asyncUtilTimeout: 3000 });

const T0 = Date.parse('2026-11-30T10:00:00.000Z');
const HOUR = 3_600_000;

function setup(path: string, before?: (c: MockClient) => void) {
  const clock = new VirtualClock(T0);
  const client = new MockClient({ clock, latency: 0, storage: memoryStorage() });
  before?.(client);
  render(
    <App
      initialPath={path}
      appClient={{ client, controls: client.controls, startScenario: null }}
    />,
  );
  const advance = async (ms: number) => {
    await act(async () => {
      clock.advanceBy(ms);
      await new Promise((r) => setTimeout(r, 0));
    });
  };
  return { client, advance };
}

const list = () => screen.findByRole('navigation', { name: 'Inbox items' });
const details = () => screen.findByRole('region', { name: 'Details' });

beforeEach(() => {
  localStorage.clear();
});

describe('Inbox', () => {
  it('lists pending approvals first with filters, and shows the first one', async () => {
    setup('/inbox');
    await screen.findByRole('heading', { level: 1, name: 'Inbox' });
    const nav = await list();
    const links = await within(nav).findAllByRole('link');
    // seeded: A-1 (2m), A-2 (5m), A-3 (12m), A-4 (1h) pending, newest first
    expect(links.slice(0, 4).map((l) => l.textContent)).toEqual([
      expect.stringContaining('Edit 2 files in /src'),
      expect.stringContaining('Run: npm test'),
      expect.stringContaining('Post message to Slack #marketing'),
      expect.stringContaining('Delete 14 files in /tmp-exports'),
    ]);
    // first item is open in the detail pane, with diff tabs
    const pane = await details();
    await within(pane).findByRole('heading', { level: 2, name: /Edit 2 files in \/src/ });
    expect(within(pane).getByText(/Policy: Assisted → edits need approval/)).toBeTruthy();
    const tabs = within(pane).getByRole('tablist', { name: 'Files' });
    expect(
      within(tabs)
        .getAllByRole('tab')
        .map((t) => t.textContent),
    ).toEqual(['Checkout.tsx', 'price.ts']);
    await userEvent.setup().click(within(tabs).getByRole('tab', { name: 'price.ts' }));
    expect(within(pane).getByLabelText('Diff of src/lib/price.ts')).toBeTruthy();

    // filter: failures only
    await userEvent.setup().click(screen.getByRole('radio', { name: /Failures/ }));
    await waitFor(() =>
      expect(
        within(nav)
          .getAllByRole('link')
          .map((l) => l.textContent),
      ).toEqual([expect.stringContaining('Sort Downloads folder failed')]),
    );
    expect(
      within(await details()).getByText(/Permission denied: Downloads is read-only/),
    ).toBeTruthy();
  });

  it('F11: approving in the Inbox resumes the waiting session', async () => {
    const user = userEvent.setup();
    const { client, advance } = setup('/inbox/A-1');
    const pane = await details();
    await within(pane).findByRole('heading', { level: 2, name: /Edit 2 files/ });
    expect((await client.getTask('T-142')).status).toBe('needs_approval');
    await user.click(within(pane).getByRole('button', { name: /^Approve/ }));
    await screen.findByText('Approved', { selector: '[data-sonner-toast] *' });
    // moved on to the next pending approval
    await within(await details()).findByRole('heading', { level: 2, name: /Run: npm test/ });
    await advance(60_000);
    await waitFor(async () =>
      expect((await client.getTask('T-142')).status).not.toBe('needs_approval'),
    );
    expect((await client.getApproval('A-1')).status).toBe('approved');
  });

  it('F11: Always allow approves and saves a rule', async () => {
    const user = userEvent.setup();
    const { client } = setup('/inbox/A-2');
    const pane = await details();
    await within(pane).findByRole('heading', { level: 2, name: /Run: npm test/ });
    expect(within(pane).getByText('$ npm test')).toBeTruthy();
    await user.click(
      within(pane).getByRole('button', { name: /Always allow the command npm test/ }),
    );
    await waitFor(async () =>
      expect(await client.listRules()).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            kind: 'command',
            pattern: 'npm test',
            sourceApprovalId: 'A-2',
          }),
        ]),
      ),
    );
    // going back to it shows the decision and the rule
    await user.click(within(await list()).getByRole('link', { name: /Run: npm test/ }));
    const decided = await details();
    await within(decided).findByText(/Rule saved:/);
    expect(within(decided).getByRole('link', { name: 'Settings › Security' })).toBeTruthy();
  });

  it('keyboard: D opens the note, the note goes back with the denial; A approves', async () => {
    const user = userEvent.setup();
    const { client } = setup('/inbox/A-3');
    const pane = await details();
    await within(pane).findByRole('heading', { level: 2, name: /Post message to Slack/ });
    expect(within(pane).getByLabelText('Message preview').textContent).toMatch(/Weekly SEO/);
    await user.keyboard('d');
    const note = await within(pane).findByLabelText('Tell the agent why (optional)');
    await waitFor(() => expect(document.activeElement).toBe(note));
    await user.type(note, 'Not this week');
    await user.click(within(pane).getByRole('button', { name: 'Deny with note' }));
    await waitFor(async () =>
      expect(await client.getApproval('A-3')).toMatchObject({
        status: 'denied',
        note: 'Not this week',
      }),
    );
    // next open item is selected; A approves it
    await within(await details()).findByRole('heading', { level: 2, name: /Delete 14 files/ });
    await user.keyboard('a');
    await waitFor(async () => expect((await client.getApproval('A-4')).status).toBe('approved'));
  });

  it('F12: an unanswered approval auto-denies after the timeout', async () => {
    const { client, advance } = setup('/inbox/A-4');
    const pane = await details();
    await within(pane).findByRole('heading', { level: 2, name: /Delete 14 files/ });
    expect(within(pane).getByTestId('countdown').textContent).toBe('23h 0m');
    expect(within(pane).getByText(/timeout 24h, Settings › Security/)).toBeTruthy();
    await advance(23 * HOUR + 1000);
    await within(await details()).findByText(/Expired: auto-denied/, {
      selector: '[role=status] *',
    });
    expect(within(await details()).getByText(/after the timeout with no answer/)).toBeTruthy();
    expect(await client.getApproval('A-4')).toMatchObject({
      status: 'expired',
      decidedBy: 'timeout',
    });
    const audit = await client.listAuditLog();
    expect(audit[0]).toMatchObject({ decision: 'denied', by: 'timeout' });
  });

  it('answers an agent question from the Inbox', async () => {
    const user = userEvent.setup();
    let taskId = '';
    const { client, advance } = setup('/inbox?filter=questions', (c) => {
      taskId = c.controls.runScenario('s1').taskId!;
    });
    await advance(60_000);
    const nav = await list();
    const item = await within(nav).findByRole('link', { name: /has a question/ });
    await user.click(item);
    const card = await within(await details()).findByRole('region', { name: 'Agent question' });
    await user.click(within(card).getByRole('button', { name: /Checkout first/ }));
    await waitFor(async () =>
      expect((await client.getTask(taskId)).status).not.toBe('needs_input'),
    );
  });

  it('toasts when an agent starts waiting, with a link to review it', async () => {
    const user = userEvent.setup();
    const { client, advance } = setup('/tasks');
    await screen.findByRole('heading', { level: 1, name: 'Tasks' });
    act(() => {
      client.controls.inject('approval');
    });
    await advance(1000);
    const toast = await screen.findByText(/wants|Edit|approval/i, {
      selector: '[data-sonner-toast] [data-title]',
    });
    const box = toast.closest('[data-sonner-toast]') as HTMLElement;
    await user.click(within(box).getByRole('button', { name: 'Review' }));
    await screen.findByRole('heading', { level: 1, name: 'Inbox' });
  });
});
