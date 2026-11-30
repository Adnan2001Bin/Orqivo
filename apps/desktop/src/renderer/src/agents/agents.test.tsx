// @vitest-environment jsdom
// C07: Agents table (sort, filters, teams) and the agent builder (validation, save, access, test
// panel, delete) on the mock, through the whole app.
import { MockClient, VirtualClock, memoryStorage } from '@orqivo/mock';
import { act, configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

configure({ asyncUtilTimeout: 3000 });

const T0 = Date.parse('2026-11-30T10:00:00.000Z');

function setup(path: string) {
  const clock = new VirtualClock(T0);
  const client = new MockClient({ clock, latency: 0, storage: memoryStorage() });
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

const pageTitle = (name: string | RegExp) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 3000 });

/** Agent names in table order. */
const tableNames = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((r) => r.getAttribute('data-agent-id'));

beforeEach(() => {
  localStorage.clear();
});

describe('Agents table', () => {
  it('lists every agent with its permission and status, sorted by name', async () => {
    setup('/agents');
    await pageTitle('Agents');
    const table = await screen.findByRole('table', { name: 'Agents' });
    await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(7));
    const dev = within(table).getByRole('row', { name: /Dev Assistant/ });
    expect(within(dev).getByText('Assisted')).toBeTruthy();
    expect(dev.querySelector('[data-status]')).toBeTruthy();
    expect(tableNames(table)).toEqual([
      'code-reviewer',
      'dev-assistant',
      'file-organizer',
      'research-agent',
      'seo-agent',
      'tester',
    ]);
    expect(
      within(table).getByRole('columnheader', { name: /Agent/ }).getAttribute('aria-sort'),
    ).toBe('ascending');
  });

  it('sorts by a column and flips direction on a second click', async () => {
    const user = userEvent.setup();
    setup('/agents');
    const table = await screen.findByRole('table', { name: 'Agents' });
    await waitFor(() => expect(within(table).getAllByRole('row')).toHaveLength(7));
    await user.click(within(table).getByRole('button', { name: /^Runs/ }));
    // most runs first: Dev Assistant has 1204
    await waitFor(() => expect(tableNames(table)[0]).toBe('dev-assistant'));
    expect(
      within(table).getByRole('columnheader', { name: /Runs/ }).getAttribute('aria-sort'),
    ).toBe('descending');
    await user.click(within(table).getByRole('button', { name: /^Runs/ }));
    await waitFor(() => expect(tableNames(table)[0]).toBe('file-organizer'));
  });

  it('filters by search, permission and team', async () => {
    const user = userEvent.setup();
    setup('/agents?perm=read_only');
    const table = await screen.findByRole('table', { name: 'Agents' });
    await waitFor(() =>
      expect(tableNames(table).sort()).toEqual(['code-reviewer', 'research-agent']),
    );
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(tableNames(table)).toHaveLength(6));

    await user.type(screen.getByRole('textbox', { name: 'Search agents' }), 'vitest');
    await waitFor(() => expect(tableNames(table)).toEqual(['tester']));
    await user.clear(screen.getByRole('textbox', { name: 'Search agents' }));

    const teams = screen.getByRole('navigation', { name: 'Teams' });
    const team = within(teams).getAllByRole('button')[1]!; // biggest team
    await user.click(team);
    expect(team.getAttribute('aria-pressed')).toBe('true');
    await waitFor(() => expect(tableNames(table).length).toBeLessThan(6));
  });
});

describe('Agent builder', () => {
  it('F07: blocks save without a name, creates an agent, edits persist, delete removes the row', async () => {
    const user = userEvent.setup();
    const { client } = setup('/agents/new');
    await pageTitle('New agent');

    // no name → not saved, the error shows on Profile
    await user.click(screen.getByRole('button', { name: 'Create agent' }));
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Name' }).getAttribute('aria-invalid')).toBe(
        'true',
      ),
    );
    expect(screen.getAllByText('Give the agent a name.').length).toBeGreaterThan(0);
    expect(await client.listAgents()).toHaveLength(6);

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Docs Helper');
    await user.type(screen.getByRole('textbox', { name: 'Role' }), 'Explains code');
    await user.click(screen.getByRole('button', { name: 'E-commerce' }));
    await user.click(screen.getByRole('tab', { name: 'Permissions' }));
    // new agents start at the owner's default: Read-only
    expect(screen.getByRole('radio', { name: /Read-only/ }).getAttribute('aria-checked')).toBe(
      'true',
    );
    await user.click(screen.getByRole('radio', { name: /Autonomous/ }));
    await user.click(screen.getByRole('button', { name: 'Create agent' }));

    await pageTitle('Docs Helper');
    const saved = (await client.listAgents()).find((a) => a.name === 'Docs Helper')!;
    expect(saved).toMatchObject({ permissionLevel: 'autonomous', workspaceIds: ['ecommerce'] });

    // edit → save → persisted
    await user.click(screen.getByRole('tab', { name: 'Profile' }));
    const role = screen.getByRole('textbox', { name: 'Role' });
    await user.clear(role);
    await user.type(role, 'Answers questions about the code');
    await user.click(screen.getByRole('button', { name: 'Save agent' }));
    await waitFor(async () =>
      expect((await client.getAgent(saved.id)).role).toBe('Answers questions about the code'),
    );

    // the table shows the new row with its permission chip
    await user.click(screen.getAllByRole('link', { name: 'Agents' })[0]!);
    const table = await screen.findByRole('table', { name: 'Agents' });
    const row = await within(table).findByRole('row', { name: /Docs Helper/ });
    expect(within(row).getByText('Autonomous')).toBeTruthy();

    // delete from the row menu, with a confirm
    await user.click(within(row).getByRole('button', { name: 'Actions for Docs Helper' }));
    await user.click(await screen.findByRole('menuitem', { name: /Delete/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete Docs Helper?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete agent' }));
    await waitFor(() =>
      expect(within(table).queryByRole('row', { name: /Docs Helper/ })).toBeNull(),
    );
    expect((await client.listAgents()).some((a) => a.id === saved.id)).toBe(false);
  });

  it('access tab: folders are editable, protected paths are locked', async () => {
    const user = userEvent.setup();
    const { client } = setup('/agents/dev-assistant?tab=access');
    await pageTitle('Dev Assistant');
    const tree = await screen.findByRole('list', { name: 'Folder access in E-commerce' });
    const env = within(tree)
      .getAllByRole('listitem')
      .find((li) => li.getAttribute('data-path') === '.env')!;
    expect(within(env).getByText('None · protected')).toBeTruthy();
    expect(within(env).queryByRole('radio')).toBeNull();

    const docs = within(tree)
      .getAllByRole('listitem')
      .find((li) => li.getAttribute('data-path') === 'docs')!;
    await user.click(within(docs).getByRole('radio', { name: 'Write' }));
    await waitFor(async () =>
      expect(
        (await client.getWorkspace('ecommerce')).folders.find((f) => f.path === 'docs')?.access,
      ).toBe('write'),
    );
  });

  it('permissions tab: switches follow the level and blocked commands can’t be allowlisted', async () => {
    const user = userEvent.setup();
    setup('/agents/code-reviewer?tab=permissions');
    await pageTitle('Code Reviewer');
    // Read-only: nothing to ask, everything denied
    const del = await screen.findByRole('switch', { name: 'Deleting files' });
    expect(del.hasAttribute('disabled')).toBe(true);
    expect(screen.getByText(/Edits, writes, deletes, terminal commands/)).toBeTruthy();
    expect(screen.getAllByText('Never allowed at Read-only')).toHaveLength(4);

    await user.click(screen.getByRole('radio', { name: /Autonomous/ }));
    const cmds = screen.getByRole('switch', {
      name: 'Running terminal commands not on the allowlist',
    });
    expect(cmds.hasAttribute('disabled')).toBe(false);
    expect(screen.getByRole('switch', { name: 'Deleting files' }).hasAttribute('disabled')).toBe(
      true,
    );

    const add = screen.getByRole('textbox', { name: 'Add a command' });
    await user.type(add, 'rm -rf build{Enter}');
    expect(await screen.findByText(/always blocked/)).toBeTruthy();
    await user.clear(add);
    await user.type(add, 'npm test{Enter}');
    const list = screen.getByRole('list', { name: 'Allowed commands' });
    expect(within(list).getByText('npm test')).toBeTruthy();
    expect(screen.getByText(/· unsaved changes/)).toBeTruthy();
  });

  it('test panel: a sandbox run streams, blocks edits, and saves nothing', async () => {
    const user = userEvent.setup();
    const { client, advance } = setup('/agents/dev-assistant');
    await pageTitle('Dev Assistant');
    const tasksBefore = (await client.listTasks()).length;
    await user.type(
      screen.getByRole('textbox', { name: 'Test prompt' }),
      'Fix the checkout total{Enter}',
    );
    const run = screen.getByRole('list', { name: 'Test run' });
    await waitFor(() => expect(run.textContent).toMatch(/Fix the checkout total/));
    await advance(30_000);
    await waitFor(() => expect(run.textContent).toMatch(/Blocked: test runs are read-only/));
    await waitFor(() =>
      expect(run.textContent).toMatch(/As Assisted, a real run would ask you first/),
    );
    expect((await client.listTasks()).length).toBe(tasksBefore);
  });

  it('unknown agent shows a not-found state', async () => {
    setup('/agents/nobody');
    expect(await screen.findByText('Agent not found')).toBeTruthy();
  });
});
