// @vitest-environment jsdom
// C08: the agent session on the mock scenarios: F08 (question), F09 (approve → changes → revert),
// F10 (deny with note, stop, retry) and two sessions running side by side.
import { MockClient, VirtualClock, memoryStorage } from '@orqivo/mock';
import { act, configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

configure({ asyncUtilTimeout: 3000 });

const T0 = Date.parse('2026-11-30T10:00:00.000Z');

function setup(start: (c: MockClient) => string) {
  const clock = new VirtualClock(T0);
  const client = new MockClient({ clock, latency: 0, storage: memoryStorage() });
  const taskId = start(client);
  render(
    <App
      initialPath={`/tasks/${taskId}`}
      appClient={{ client, controls: client.controls, startScenario: null }}
    />,
  );
  const advance = async (ms: number) => {
    await act(async () => {
      clock.advanceBy(ms);
      await new Promise((r) => setTimeout(r, 0));
    });
  };
  return { client, taskId, advance };
}

const s1 = (c: MockClient) => c.controls.runScenario('s1').taskId!;
const conversation = () => screen.findByRole('list', { name: 'Conversation' });

/** Run S1 up to its question and answer option 1. */
async function answerFirst(
  user: ReturnType<typeof userEvent.setup>,
  advance: (ms: number) => Promise<void>,
) {
  await advance(60_000);
  const card = await screen.findByRole('region', { name: 'Agent question' });
  expect(within(card).getByText('Recommended')).toBeTruthy();
  await user.click(within(card).getByRole('button', { name: /Checkout first/ }));
  await waitFor(() => expect(card.textContent).toMatch(/You answered: Checkout first/));
  await advance(60_000);
  return screen.findByRole('region', { name: /^Approval: / });
}

beforeEach(() => {
  localStorage.clear();
});

describe('Agent session', () => {
  it('shows the three panes: session list, conversation with plan, changes', async () => {
    const { advance } = setup(s1);
    await screen.findByRole('heading', { level: 1, name: /T-143 · / });
    expect(screen.getByRole('navigation', { name: 'Sessions' })).toBeTruthy();
    expect(screen.getByRole('complementary', { name: 'Changes' })).toBeTruthy();
    await advance(20_000);
    const plan = await screen.findByRole('region', { name: 'Plan' });
    expect(plan.textContent).toMatch(/Plan \d\/7/);
    const log = await conversation();
    // tool calls expand to show input and output
    const tool = log.querySelector('[data-kind=tool] details')!;
    expect(tool.textContent).toMatch(/Glob/);
    expect(tool.textContent).toMatch(/Input/);
  });

  it('F08: S1 asks a question → picking option 1 continues the run', async () => {
    const user = userEvent.setup();
    const { client, taskId, advance } = setup(s1);
    const approval = await answerFirst(user, advance);
    expect(approval).toBeTruthy();
    expect((await client.getTask(taskId)).status).toBe('needs_approval');
  });

  it('F09: approve → files appear in Changes → Revert removes one', async () => {
    const user = userEvent.setup();
    const { client, taskId, advance } = setup(s1);
    const approval = await answerFirst(user, advance);
    // the inline card shows the diff before you decide
    expect(within(approval).getByLabelText('Diff of src/checkout/Checkout.tsx')).toBeTruthy();
    await user.click(within(approval).getByRole('button', { name: 'Approve' }));
    await advance(120_000);
    const files = await screen.findByRole('list', { name: 'Changed files' });
    await waitFor(() => expect(within(files).getAllByRole('listitem')).toHaveLength(3));
    expect(await screen.findByRole('region', { name: 'Report' })).toBeTruthy();

    await user.click(within(files).getByRole('button', { name: 'Revert src/lib/price.ts' }));
    await waitFor(() => expect(within(files).getAllByRole('listitem')).toHaveLength(2));
    expect((await client.getTask(taskId)).changedFiles.map((f) => f.path)).not.toContain(
      'src/lib/price.ts',
    );
  });

  it('F10: deny with a note → the agent adapts and changes nothing', async () => {
    const user = userEvent.setup();
    const { client, taskId, advance } = setup(s1);
    const approval = await answerFirst(user, advance);
    await user.click(within(approval).getByRole('button', { name: 'Deny' }));
    await user.type(
      within(approval).getByRole('textbox', { name: /Tell the agent why/ }),
      'Not this week',
    );
    await user.click(within(approval).getByRole('button', { name: 'Deny with note' }));
    await advance(120_000);
    const log = await conversation();
    await waitFor(() => expect(log.textContent).toMatch(/You said: “Not this week”/));
    const t = await client.getTask(taskId);
    expect(t.status).toBe('completed');
    expect(t.changedFiles).toHaveLength(0);
  });

  it('F10: Stop → Cancelled; Retry → a new run opens', async () => {
    const user = userEvent.setup();
    const { client, taskId, advance } = setup(s1);
    await advance(5_000);
    await user.click(await screen.findByRole('button', { name: 'Stop' }));
    await waitFor(async () => expect((await client.getTask(taskId)).status).toBe('cancelled'));
    const log = await conversation();
    await waitFor(() => expect(log.textContent).toMatch(/Stopped by you/));

    await user.click(await screen.findByRole('button', { name: 'Retry' }));
    await screen.findByRole('heading', { level: 1, name: /^T-144 · / });
    expect((await client.getTask('T-144')).status).not.toBe('cancelled');
  });

  it('two sessions run in parallel; switching keeps both streams intact', async () => {
    const user = userEvent.setup();
    const { client, advance } = setup((c) => {
      s1(c);
      return c.controls.runScenario('s2').taskId!;
    });
    await screen.findByRole('heading', { level: 1, name: /T-144 · / });
    await advance(20_000);
    const list = screen.getByRole('navigation', { name: 'Sessions' });
    // S1 has asked its question by now: wait for its card to settle in “Needs you”
    await waitFor(() =>
      expect(within(list).getByRole('link', { name: /T-143/ }).textContent).toMatch(
        /Waiting for your answer/,
      ),
    );
    await user.click(within(list).getByRole('link', { name: /T-143/ }));
    await screen.findByRole('heading', { level: 1, name: /T-143 · / });
    await advance(20_000);
    const log = await conversation();
    await waitFor(() => expect(log.querySelectorAll('[data-kind=tool]').length).toBeGreaterThan(1));
    // the other session kept running meanwhile, and its events are all there
    const s2Events = await client.listTaskEvents('T-144');
    expect(s2Events.length).toBeGreaterThan(4);
    // S2 may have finished meanwhile (its card moves to Done): go back with the top bar
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await screen.findByRole('heading', { level: 1, name: /T-144 · / });
    const log2 = await conversation();
    await waitFor(() =>
      expect(log2.querySelectorAll('[data-kind=tool]').length).toBe(
        s2Events.filter((e) => e.type === 'tool.use').length,
      ),
    );
  });

  it('Terminal view renders the same stream', async () => {
    const user = userEvent.setup();
    const { advance } = setup(s1);
    await advance(20_000);
    await user.click(await screen.findByRole('radio', { name: 'Terminal' }));
    const term = await screen.findByLabelText('Terminal output');
    expect(term.textContent).toMatch(/⏺ Glob\(/);
    expect(screen.queryByRole('list', { name: 'Conversation' })).toBeNull();
    await user.click(screen.getByRole('radio', { name: 'Split' }));
    expect(await conversation()).toBeTruthy();
    expect(screen.getByLabelText('Terminal output')).toBeTruthy();
  });
});
