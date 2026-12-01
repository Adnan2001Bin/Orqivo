// @vitest-environment jsdom
// C05: template-first onboarding on a fresh install (through the whole app) + first-run empty
// states. The connection rules (API key, never Claude.ai credentials) are checked on every step.
import { MockClient, VirtualClock, memoryStorage } from '@orqivo/mock';
import { act, cleanup, configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

configure({ asyncUtilTimeout: 3000 });

const T0 = Date.parse('2026-11-30T10:00:00.000Z');
const KEY = `sk-ant-api03-${'Qw3_e-R4t5'.repeat(5)}`;

function setup(path: string, opts: { onboarded?: boolean } = {}) {
  const clock = new VirtualClock(T0);
  const client = new MockClient({ clock, latency: 0, storage: memoryStorage() });
  client.controls.firstRun();
  if (opts.onboarded) {
    const s = client.backend.db.settings;
    s.account.email = 'new@example.com';
    s.connection.apiKeyHint = 'sk-ant-•••• abcd';
    s.onboarding.completedAt = new Date(T0).toISOString();
  }
  render(
    <App
      initialPath={path}
      appClient={{ client, controls: client.controls, startScenario: null }}
    />,
  );
  return { client, clock };
}

/** Unmount and render the app again on the same client (e.g. at a deeper URL). */
function cleanupAndRender(client: MockClient, path: string) {
  cleanup();
  render(
    <App
      initialPath={path}
      appClient={{ client, controls: client.controls, startScenario: null }}
    />,
  );
}

const pageTitle = (name: string | RegExp) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 3000 });

/** No screen may ask for a Claude.ai email or a password of any kind. */
function expectNoClaudeCredentialFields() {
  expect(screen.queryByLabelText(/password/i)).toBeNull();
  expect(screen.queryByLabelText(/claude(\.ai)? (email|account)/i)).toBeNull();
  for (const input of document.querySelectorAll('input')) {
    const label = input.labels?.[0]?.textContent ?? input.getAttribute('aria-label') ?? '';
    if (input.type === 'password') expect(label).toMatch(/api key|replace the key/i);
  }
}

beforeEach(() => {
  localStorage.clear();
});

describe('onboarding', () => {
  it('a fresh install opens onboarding from any app page, at the first unfinished step', async () => {
    setup('/agents');
    await pageTitle('Create your Orqivo account');
    expect(screen.getByText('STEP 1 OF 4')).toBeTruthy();
    expectNoClaudeCredentialFields();
  });

  it('a URL cannot skip ahead', async () => {
    setup('/onboarding?step=4&goal=development');
    await pageTitle('Create your Orqivo account');
  });

  it('finishing a step does not move on by itself (Continue does)', async () => {
    const user = userEvent.setup();
    setup('/onboarding');
    await pageTitle('Create your Orqivo account');
    await user.type(screen.getByLabelText('Email for your Orqivo account'), 'new@example.com');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await pageTitle('Connect your Claude');
    await user.type(screen.getByLabelText('Anthropic API key'), KEY);
    await user.click(screen.getByRole('button', { name: 'Verify' }));
    await screen.findByTestId('key-connected');
    await screen.findByRole('list', { name: 'System check results' });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Connect your Claude');
  });

  it(
    'goes account → key → team → folder → running session, Read-only by default',
    {
      timeout: 20_000,
    },
    async () => {
      const user = userEvent.setup();
      const { client } = setup('/onboarding');

      // 1 · account
      await pageTitle('Create your Orqivo account');
      const email = screen.getByLabelText('Email for your Orqivo account');
      await user.type(email, 'not-an-email');
      await user.click(screen.getByRole('button', { name: 'Continue' }));
      expect(await screen.findByText(/Enter an email like/)).toBeTruthy();
      await user.clear(email);
      await user.type(email, 'new@example.com');
      await user.click(screen.getByRole('button', { name: 'Continue' }));

      // 2 · connect Claude
      await pageTitle('Connect your Claude');
      expectNoClaudeCredentialFields();
      expect(screen.getByText('Optional · after legal OK')).toBeTruthy();
      expect(
        screen.getByRole('button', { name: /Open Claude Code login/ }).hasAttribute('disabled'),
      ).toBe(true);
      const keyInput = screen.getByLabelText('Anthropic API key');
      expect(keyInput.getAttribute('type')).toBe('password');
      const cont = () => screen.getByRole('button', { name: 'Continue' });
      expect(cont().hasAttribute('disabled')).toBe(true);

      await user.type(keyInput, 'sk-proj-123');
      await user.click(screen.getByRole('button', { name: 'Verify' }));
      expect(await screen.findByText(/start with “sk-ant-”/)).toBeTruthy();
      expect(keyInput.getAttribute('aria-invalid')).toBe('true');

      await user.clear(keyInput);
      await user.type(keyInput, `sk-ant-oat01-${'x'.repeat(60)}`);
      await user.click(screen.getByRole('button', { name: 'Verify' }));
      expect(await screen.findByText(/sign-in token, not an API key/)).toBeTruthy();

      await user.clear(keyInput);
      await user.type(keyInput, KEY);
      await user.click(screen.getByRole('button', { name: 'Verify' }));
      expect((await screen.findByTestId('key-connected')).textContent).toContain(KEY.slice(-4));
      const results = await screen.findByRole('list', { name: 'System check results' });
      await waitFor(() =>
        expect(
          within(results)
            .getAllByRole('listitem')
            .map((li) => li.dataset.state),
        ).toEqual(['ok', 'ok', 'ok', 'ok']),
      );
      // only the masked hint is kept
      expect(JSON.stringify(client.backend.db)).not.toContain(KEY);
      await waitFor(() => expect(cont().hasAttribute('disabled')).toBe(false));
      await user.click(cont());

      // 3 · goal + team preview
      await pageTitle('What should your agents help with?');
      expect(screen.getByText(/Pick a goal to see the team/)).toBeTruthy();
      await user.click(screen.getByRole('radio', { name: /Research topics/ }));
      const preview = await screen.findByRole('region', { name: 'Team preview' });
      await waitFor(() =>
        expect(within(preview).getByRole('heading', { level: 2 }).textContent).toBe(
          'Research Desk',
        ),
      );
      await user.click(screen.getByRole('radio', { name: /Build software/ }));
      await waitFor(() =>
        expect(within(preview).getByRole('heading', { level: 2 }).textContent).toBe(
          'Full-Stack Dev Team',
        ),
      );
      const agents = within(preview).getByRole('list', { name: 'Agents in this team' });
      expect(within(agents).getAllByRole('listitem')).toHaveLength(4);
      expect(within(agents).getAllByText('Read-only')).toHaveLength(4);
      await user.click(screen.getByRole('button', { name: 'Continue' }));

      // 4 · folder & permissions
      await pageTitle('Choose a folder and review permissions');
      const install = screen.getByRole('button', { name: 'Install team & start' });
      expect(install.hasAttribute('disabled')).toBe(true);
      const review = screen.getByRole('region', { name: 'Review permissions' });
      for (const name of ['Dev Assistant', 'Code Reviewer', 'Tester', 'Docs Writer'])
        expect(
          within(review).getByRole('combobox', { name: `Permission for ${name}` }).textContent,
        ).toContain('Read-only');
      expect(within(review).getAllByText('Template suggests Assisted')).toHaveLength(2);

      await user.click(await screen.findByRole('button', { name: 'furniture-shop' }));
      await user.click(screen.getByRole('button', { name: 'Use this folder' }));
      const access = await screen.findByRole('list', { name: 'Folder access in furniture-shop' });
      expect(within(access).getByText('None · protected')).toBeTruthy();

      await waitFor(() => expect(install.hasAttribute('disabled')).toBe(false));
      await user.click(install);

      // lands in the session of the first task
      await pageTitle(/^T-1 · /);
      const installed = await client.listAgents();
      expect(installed.map((a) => a.permissionLevel)).toEqual([
        'read_only',
        'read_only',
        'read_only',
        'read_only',
      ]);
      const settings = await client.getSettings();
      expect(settings.onboarding.completedAt).not.toBeNull();
      expect(settings.account.email).toBe('new@example.com');
      const task = await client.getTask('T-1');
      expect(task.agentId).toBe('dev-assistant');
      expect(task.workspaceId).toBe('furniture-shop');
    },
  );

  it(
    '“Use template suggestions” raises the suggested agents in one click, and can be undone',
    {
      timeout: 20_000,
    },
    async () => {
      const user = userEvent.setup();
      const { client } = setup('/onboarding');
      const s = client.backend.db.settings;
      s.account.email = 'new@example.com';
      s.connection.apiKeyHint = 'sk-ant-•••• abcd';
      // re-enter at step 4 with the goal picked
      await pageTitle(/./);
      cleanupAndRender(client, '/onboarding?step=4&goal=development');
      await pageTitle('Choose a folder and review permissions');
      const review = screen.getByRole('region', { name: 'Review permissions' });
      const level = (name: string) =>
        within(review).getByRole('combobox', { name: `Permission for ${name}` }).textContent;

      await user.click(within(review).getByRole('button', { name: 'Use template suggestions' }));
      expect(level('Dev Assistant')).toContain('Assisted');
      expect(level('Tester')).toContain('Assisted');
      expect(level('Code Reviewer')).toContain('Read-only');
      expect(within(review).getByRole('status').textContent).toMatch(
        /You raised: Dev Assistant, Tester/,
      );
      // undo
      await user.click(within(review).getByRole('button', { name: 'Back to Read-only' }));
      expect(level('Dev Assistant')).toContain('Read-only');
      // apply again and install: the chosen levels are what gets installed
      await user.click(within(review).getByRole('button', { name: 'Use template suggestions' }));
      await user.click(await screen.findByRole('button', { name: 'furniture-shop' }));
      await user.click(screen.getByRole('button', { name: 'Use this folder' }));
      await screen.findByRole('list', { name: 'Folder access in furniture-shop' });
      const install = screen.getByRole('button', { name: 'Install team & start' });
      await waitFor(() => expect(install.hasAttribute('disabled')).toBe(false));
      await user.click(install);
      await pageTitle(/^T-1 · /);
      expect((await client.listAgents()).map((a) => [a.name, a.permissionLevel])).toEqual([
        ['Dev Assistant', 'assisted'],
        ['Code Reviewer', 'read_only'],
        ['Tester', 'assisted'],
        ['Docs Writer', 'read_only'],
      ]);
    },
  );

  it('shows a fix-it state when a check fails, and blocks Continue', async () => {
    const user = userEvent.setup();
    const { client } = setup('/onboarding');
    client.controls.setRuntimeState('error');
    await pageTitle('Create your Orqivo account');
    await user.type(screen.getByLabelText('Email for your Orqivo account'), 'new@example.com');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await pageTitle('Connect your Claude');
    await user.type(screen.getByLabelText('Anthropic API key'), KEY);
    await user.click(screen.getByRole('button', { name: 'Verify' }));
    const results = await screen.findByRole('list', { name: 'System check results' });
    const test = await waitFor(() => {
      const li = results.querySelector('[data-check="test"]') as HTMLElement;
      expect(li.dataset.state).toBe('fail');
      return li;
    });
    expect(within(test).getByText(/^Fix:/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Continue' }).hasAttribute('disabled')).toBe(true);

    // fixed → re-run → continue
    await act(async () => client.controls.setRuntimeState('healthy'));
    await user.click(screen.getByRole('button', { name: /Re-run/ }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Continue' }).hasAttribute('disabled')).toBe(false),
    );
  });
});

describe('first-run empty states', () => {
  it('Home renders on an empty install', async () => {
    setup('/', { onboarded: true });
    await pageTitle('Home');
    expect(screen.queryByText(/Something went wrong/i)).toBeNull();
  });

  it('Agents: Browse templates + New agent', async () => {
    setup('/agents', { onboarded: true });
    expect(await screen.findByText('No agents yet')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Browse templates/ }).getAttribute('href')).toBe(
      '/marketplace',
    );
    const empty = screen.getByText('No agents yet').closest('div.border-dashed') as HTMLElement;
    expect(within(empty).getByRole('link', { name: /New agent/ })).toBeTruthy();
  });

  it('Tasks: Ask an agent (the dialog points to templates when there are no agents)', async () => {
    const user = userEvent.setup();
    setup('/tasks', { onboarded: true });
    expect(await screen.findByText('No tasks yet')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Ask an agent/ }));
    const dialog = await screen.findByRole('dialog', { name: 'New task' });
    expect(within(dialog).getByText(/You have no agents yet/)).toBeTruthy();
  });

  it('Workspaces: Add folder adds a read-only workspace', async () => {
    const user = userEvent.setup();
    const { client } = setup('/workspaces', { onboarded: true });
    expect(await screen.findByText('No workspaces yet')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Add folder/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Add folder' });
    await user.click(await within(dialog).findByRole('button', { name: 'blog' }));
    await user.click(within(dialog).getByRole('button', { name: 'Add folder' }));
    await waitFor(async () => expect(await client.listWorkspaces()).toHaveLength(1));
    const [ws] = await client.listWorkspaces();
    expect(ws!.folders.every((f) => f.access === 'read')).toBe(true);
  });
});
