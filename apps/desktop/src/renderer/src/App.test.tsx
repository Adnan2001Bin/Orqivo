// @vitest-environment jsdom
import { MockClient, VirtualClock, memoryStorage } from '@orqivo/mock';
import { TERMINAL_TASK_STATUSES } from '@orqivo/shared';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';

const T0 = Date.parse('2026-11-30T10:00:00.000Z');

function setup(path = '/') {
  const client = new MockClient({
    clock: new VirtualClock(T0),
    latency: 0,
    storage: memoryStorage(),
  });
  const utils = render(
    <App
      initialPath={path}
      appClient={{ client, controls: client.controls, startScenario: null }}
    />,
  );
  return { client, ...utils };
}

const pageTitle = (name: string | RegExp) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 3000 });

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

describe('App shell', () => {
  it('renders the frame: sidebar groups, breadcrumb, runtime pill, status bar', async () => {
    setup('/');
    await pageTitle('Home');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    for (const g of ['Work', 'Automate', 'Configure', 'Insights'])
      expect(within(nav).getByRole('group', { name: g })).toBeTruthy();
    expect(within(nav).getByRole('link', { name: 'Home' }).getAttribute('data-status')).toBe(
      'active',
    );
    expect(within(nav).getByRole('button', { name: /New task/ })).toBeTruthy();
    expect(await within(nav).findByText('Founding member · everything unlocked')).toBeTruthy();
    expect(
      (await screen.findByRole('link', { name: /Claude · API key · healthy/ })).getAttribute(
        'href',
      ),
    ).toBe('/settings/claude');
    expect(screen.getByRole('button', { name: 'Stop all' })).toBeTruthy();
    const status = screen.getByRole('contentinfo', { name: 'Status bar' });
    await waitFor(() => expect(status.textContent).toMatch(/\d+ running/));
    expect(status.textContent).toMatch(/Orqivo v/);
  });

  it('shows a live Inbox badge', async () => {
    setup('/');
    await pageTitle('Home');
    const badge = await screen.findByTestId('inbox-badge');
    expect(Number(badge.textContent?.replace(/\D/g, ''))).toBeGreaterThan(0);
  });

  it.each([
    ['/agents', 'Agents'],
    ['/agents/new', 'New agent'],
    ['/tasks', 'Tasks'],
    ['/workspaces', 'Workspaces'],
    ['/workflows', 'Workflows'],
    ['/inbox', 'Inbox'],
    ['/integrations', 'Integrations'],
    ['/memory', 'Memory'],
    ['/marketplace', 'Marketplace'],
    ['/monitoring', 'Monitoring'],
    ['/settings/appearance', 'Settings'],
    ['/onboarding', 'What should your agents help with?'],
  ])('route %s renders its page', async (path, title) => {
    setup(path);
    await pageTitle(title);
  });

  it('collapses the sidebar to an icon rail on the Session page', async () => {
    setup('/tasks/T-142');
    await pageTitle(/T-142/);
    expect(screen.getByRole('navigation', { name: 'Main' }).getAttribute('data-rail')).toBe('true');
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(crumbs).getByRole('link', { name: 'Tasks' })).toBeTruthy();
    expect(within(crumbs).getByText('T-142').getAttribute('aria-current')).toBe('page');
  });

  it('the sidebar toggle collapses to the rail, is remembered, and Ctrl+B expands it', async () => {
    const user = userEvent.setup();
    const first = setup('/');
    await pageTitle('Home');
    const nav = () => screen.getByRole('navigation', { name: 'Main' });
    expect(nav().getAttribute('data-rail')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(nav().getAttribute('data-rail')).toBe('true');
    expect(localStorage.getItem('orqivo.sidebarCollapsed')).toBe('1');
    first.unmount();

    setup('/agents');
    await pageTitle('Agents');
    expect(nav().getAttribute('data-rail')).toBe('true');
    fireEvent.keyDown(window, { key: 'b', code: 'KeyB', ctrlKey: true });
    await waitFor(() => expect(nav().getAttribute('data-rail')).toBeNull());
    expect(localStorage.getItem('orqivo.sidebarCollapsed')).toBe('0');
  });

  it('on the Session page the toggle expands the rail for that visit', async () => {
    const user = userEvent.setup();
    setup('/tasks/T-142');
    await pageTitle(/T-142/);
    const nav = () => screen.getByRole('navigation', { name: 'Main' });
    expect(nav().getAttribute('data-rail')).toBe('true');
    await user.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(nav().getAttribute('data-rail')).toBeNull();
    expect(localStorage.getItem('orqivo.sidebarCollapsed')).toBeNull();
  });

  it('shows Not found for unknown paths', async () => {
    setup('/nope');
    expect(await screen.findByText('Page not found', {}, { timeout: 3000 })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy();
  });

  it('/settings opens the first settings section', async () => {
    setup('/settings');
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Account' }, { timeout: 3000 }),
    ).toBeTruthy();
  });
});

describe('Command palette', () => {
  it('Ctrl+K opens it; picking a page navigates there', async () => {
    const user = userEvent.setup();
    setup('/');
    await pageTitle('Home');
    fireEvent.keyDown(window, { key: 'k', code: 'KeyK', ctrlKey: true });
    const dialog = await screen.findByRole('dialog', { name: 'Command palette' });
    await user.type(within(dialog).getByRole('combobox'), 'Monitoring');
    await user.click(within(dialog).getByRole('option', { name: /^Monitoring/ }));
    await pageTitle('Monitoring');
  });

  it('lists New task, Stop all, workflows and workspaces', async () => {
    setup('/');
    await pageTitle('Home');
    fireEvent.keyDown(window, { key: 'k', code: 'KeyK', ctrlKey: true });
    const dialog = await screen.findByRole('dialog', { name: 'Command palette' });
    expect(within(dialog).getByRole('option', { name: /New task/ })).toBeTruthy();
    expect(within(dialog).getByRole('option', { name: /Stop all agents/ })).toBeTruthy();
    expect(await within(dialog).findAllByRole('option', { name: /^Run “/ })).not.toHaveLength(0);
    expect(await within(dialog).findAllByRole('option', { name: /^Go to / })).not.toHaveLength(0);
  });
});

describe('Stop all', () => {
  it('Ctrl+Shift+. asks to confirm (uncommitted changes), then cancels every active task', async () => {
    const user = userEvent.setup();
    const { client } = setup('/');
    await pageTitle('Home');
    const before = await client.listTasks();
    expect(before.some((t) => !TERMINAL_TASK_STATUSES.includes(t.status))).toBe(true);

    fireEvent.keyDown(window, { key: '>', code: 'Period', ctrlKey: true, shiftKey: true });
    const dialog = await screen.findByRole('dialog', { name: 'Stop all agents?' });
    expect(within(dialog).getByRole('list', { name: 'Uncommitted changes' })).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Stop all' }));

    await waitFor(async () => {
      const after = await client.listTasks();
      expect(after.every((t) => TERMINAL_TASK_STATUSES.includes(t.status))).toBe(true);
    });
    const cancelled = (await client.listTasks()).filter((t) => t.status === 'cancelled');
    expect(cancelled.length).toBeGreaterThan(0);
  });

  it('Keep running closes the dialog and stops nothing', async () => {
    const user = userEvent.setup();
    const { client } = setup('/');
    await pageTitle('Home');
    await user.click(screen.getByRole('button', { name: 'Stop all' }));
    const dialog = await screen.findByRole('dialog', { name: 'Stop all agents?' });
    await user.click(within(dialog).getByRole('button', { name: 'Keep running' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const tasks = await client.listTasks();
    expect(tasks.some((t) => t.status === 'running')).toBe(true);
  });
});

describe('Settings › Appearance', () => {
  it('changes the theme live and saves it to settings', async () => {
    const user = userEvent.setup();
    const { client } = setup('/settings/appearance');
    await screen.findByRole('heading', { level: 2, name: 'Appearance' }, { timeout: 3000 });
    await user.click(screen.getByRole('radio', { name: 'Light' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    await user.click(screen.getByRole('radio', { name: 'Classic' }));
    expect(document.documentElement.getAttribute('data-skin')).toBe('classic');
    await waitFor(async () => {
      const s = await client.getSettings();
      expect(s.theme).toMatchObject({ mode: 'light', skin: 'classic' });
    });
  });

  it('keeps a locally cached theme and writes it to settings', async () => {
    localStorage.setItem('orqivo.theme', JSON.stringify({ skin: 'classic', mode: 'dark' }));
    const { client } = setup('/');
    await pageTitle('Home');
    expect(document.documentElement.getAttribute('data-skin')).toBe('classic');
    await waitFor(async () => {
      const s = await client.getSettings();
      expect(s.theme).toMatchObject({ skin: 'classic', mode: 'dark' });
    });
  });

  it('adopts the theme saved in settings when there is no local cache', async () => {
    const client = new MockClient({
      clock: new VirtualClock(T0),
      latency: 0,
      storage: memoryStorage(),
    });
    await client.saveSettings({ theme: { mode: 'light', skin: 'classic' } });
    await act(async () => {
      render(
        <App
          initialPath="/"
          appClient={{ client, controls: client.controls, startScenario: null }}
        />,
      );
    });
    await waitFor(() => expect(document.documentElement.getAttribute('data-skin')).toBe('classic'));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
