// F01 · Every route renders inside the right frame with no console errors (C04).
// Also: axe on the shell (Home, light + dark) and the sidebar's rail collapse.
// Runs in CI only on the owner's machine (see specs/TESTING.md).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const Q = '?speed=instant&seed=1&reset=1';

// [path, h1, frame]: 'shell' = sidebar + top bar; 'rail' = collapsed sidebar; 'bare' = no shell
const ROUTES: ReadonlyArray<[string, string, 'shell' | 'rail' | 'bare']> = [
  ['/', 'Home', 'shell'],
  ['/agents', 'Agents', 'shell'],
  ['/agents/new', 'New agent', 'shell'],
  ['/agents/dev-assistant', 'Dev Assistant', 'shell'],
  ['/tasks', 'Tasks', 'shell'],
  ['/tasks/T-142', 'T-142', 'rail'],
  ['/workspaces', 'Workspaces', 'shell'],
  ['/workspaces/ecommerce', 'Workspace', 'shell'],
  ['/workflows', 'Workflows', 'shell'],
  ['/workflows/blog-pipeline', 'Workflow editor', 'rail'],
  ['/inbox', 'Inbox', 'shell'],
  ['/inbox/A-1', 'Inbox', 'shell'],
  ['/integrations', 'Integrations', 'shell'],
  ['/memory', 'Memory', 'shell'],
  ['/marketplace', 'Marketplace', 'shell'],
  ['/monitoring', 'Monitoring', 'shell'],
  ['/settings/account', 'Settings', 'shell'],
  ['/settings/claude', 'Settings', 'shell'],
  ['/settings/appearance', 'Settings', 'shell'],
  ['/settings/notifications', 'Settings', 'shell'],
  ['/settings/security', 'Settings', 'shell'],
  ['/settings/data', 'Settings', 'shell'],
  ['/settings/plan', 'Settings', 'shell'],
  ['/settings/advanced', 'Settings', 'shell'],
  ['/onboarding', 'What should your agents help with?', 'bare'],
  ['/dev/ui', 'UI gallery', 'bare'],
  ['/dev/mock', 'Mock playground', 'bare'],
];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

async function seriousViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map(
      (v) =>
        `${v.id}: ${v.help} (${v.nodes.length} nodes) ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .join(' | ')}`,
    );
}

test.describe('F01 routes', () => {
  for (const [path, title, frame] of ROUTES) {
    test(`${path} renders “${title}” without console errors`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.goto(path + Q);
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      const nav = page.getByRole('navigation', { name: 'Main' });
      if (frame === 'bare') {
        await expect(nav).toHaveCount(0);
      } else {
        await expect(nav).toBeVisible();
        await expect(page.getByRole('button', { name: 'Stop all' })).toBeVisible();
        if (frame === 'rail') await expect(nav).toHaveAttribute('data-rail', 'true');
        else await expect(nav).not.toHaveAttribute('data-rail', 'true');
      }
      expect(errors).toEqual([]);
    });
  }

  test('sidebar links navigate and mark the active page', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/' + Q);
    const nav = page.getByRole('navigation', { name: 'Main' });
    for (const name of ['Agents', 'Workflows', 'Inbox', 'Monitoring', 'Settings']) {
      await nav.getByRole('link', { name: new RegExp(`^${name}`) }).click();
      await expect(nav.getByRole('link', { name: new RegExp(`^${name}`) })).toHaveAttribute(
        'data-status',
        'active',
      );
    }
    await expect(page).toHaveURL(/\/settings\/account/);
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page).toHaveURL(/\/monitoring/);
    expect(errors).toEqual([]);
  });

  test('sidebar collapse: toggle → rail, remembered after reload, Ctrl+B expands', async ({
    page,
  }) => {
    await page.goto('/' + Q);
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav).not.toHaveAttribute('data-rail', 'true');
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await expect(nav).toHaveAttribute('data-rail', 'true');
    await expect(page.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    // the Inbox badge sits fully inside the rail, and the rail never scrolls sideways
    const badge = page.getByTestId('inbox-badge');
    await expect(badge).toBeVisible();
    const [b, n] = [await badge.boundingBox(), await nav.boundingBox()];
    expect(b && n && b.x >= n.x && b.x + b.width <= n.x + n.width && b.y >= n.y).toBe(true);
    expect(
      await nav.evaluate((el) =>
        [...el.querySelectorAll('div')].every((d) => d.scrollWidth <= d.clientWidth),
      ),
    ).toBe(true);
    // icons keep working while collapsed
    await nav.getByRole('link', { name: 'Agents' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Agents' })).toBeVisible();

    await page.reload();
    await expect(nav).toHaveAttribute('data-rail', 'true');
    await page.keyboard.press('Control+b');
    await expect(nav).not.toHaveAttribute('data-rail', 'true');
  });

  test('unknown paths show Not found inside the shell', async ({ page }) => {
    await page.goto('/no-such-page' + Q);
    await expect(page.getByText('Page not found')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  });

  test('runtime pill opens Settings › Claude connection', async ({ page }) => {
    await page.goto('/' + Q);
    await page.getByRole('link', { name: /Claude · API key · healthy/ }).click();
    await expect(page).toHaveURL(/\/settings\/claude/);
    await expect(page.getByRole('heading', { level: 2, name: 'Claude connection' })).toBeVisible();
  });

  test('Ctrl+K opens the palette and jumps to a page', async ({ page }) => {
    await page.goto('/' + Q);
    await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
    await page.keyboard.press('Control+k');
    const palette = page.getByRole('dialog', { name: 'Command palette' });
    await expect(palette).toBeVisible();
    await page.keyboard.type('marketplace');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'Marketplace' })).toBeVisible();
  });

  for (const scheme of ['dark', 'light'] as const) {
    test(`shell has no serious or critical axe violations (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/' + Q);
      await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
      await expect(page.getByTestId('inbox-badge')).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    });
  }
});
