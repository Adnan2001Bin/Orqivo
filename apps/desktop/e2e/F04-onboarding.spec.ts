// F04 · Onboarding end to end → running first session (C05). A fresh install picks “Build
// software”, installs the Full-Stack Dev Team into a folder and lands in a running session.
// Runs in CI only on the owner's machine (specs/TESTING.md).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const KEY = `sk-ant-api03-${'Qw3_e-R4t5'.repeat(5)}`;

async function seriousViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });

/** No step may ask for a Claude.ai email or password. */
async function expectNoClaudeCredentials(page: Page) {
  await expect(page.getByLabel(/password/i)).toHaveCount(0);
  await expect(page.getByLabel(/claude(\.ai)? (email|account)/i)).toHaveCount(0);
}

test.describe('F04 onboarding', () => {
  test('fresh install → Build software → Full-Stack Dev Team in a folder → running session', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    // any app page sends a fresh install to onboarding
    await page.goto('/?fresh=1');
    await expect(page).toHaveURL(/\/onboarding\?step=1/);
    await expect(h1(page)).toHaveText('Create your Orqivo account');
    await expectNoClaudeCredentials(page);
    await page.getByLabel('Email for your Orqivo account').fill('new@example.com');
    await page.getByRole('button', { name: 'Continue' }).click();

    // Connect Claude: invalid key → inline error; valid → verified + checks pass
    await expect(h1(page)).toHaveText('Connect your Claude');
    await expectNoClaudeCredentials(page);
    await expect(page.getByRole('button', { name: /Open Claude Code login/ })).toBeDisabled();
    const key = page.getByLabel('Anthropic API key');
    await key.fill('not-a-key');
    await page.getByRole('button', { name: 'Verify' }).click();
    await expect(page.getByText(/start with “sk-ant-”/)).toBeVisible();
    await expect(key).toHaveAttribute('aria-invalid', 'true');
    await key.fill(KEY);
    await page.getByRole('button', { name: 'Verify' }).click();
    await expect(page.getByTestId('key-connected')).toContainText(KEY.slice(-4));
    const checks = page.getByRole('list', { name: 'System check results' });
    await expect(checks.locator('[data-state=ok]')).toHaveCount(4);
    expect(await seriousViolations(page)).toEqual([]);
    await page.getByRole('button', { name: 'Continue' }).click();

    // Pick a team: the preview follows the goal
    await expect(h1(page)).toHaveText('What should your agents help with?');
    const preview = page.getByRole('region', { name: 'Team preview' });
    await page.getByText('Research topics').click();
    await expect(preview.getByRole('heading', { level: 2 })).toHaveText('Research Desk');
    await page.getByText('Build software').click();
    await expect(preview.getByRole('heading', { level: 2 })).toHaveText('Full-Stack Dev Team');
    await expect(preview.getByText('Read-only', { exact: true })).toHaveCount(4);
    expect(await seriousViolations(page)).toEqual([]);
    await page.getByRole('button', { name: 'Continue' }).click();

    // Folder & permissions: Read-only by default, protected paths locked
    await expect(h1(page)).toHaveText('Choose a folder and review permissions');
    const install = page.getByRole('button', { name: 'Install team & start' });
    await expect(install).toBeDisabled();
    for (const name of ['Dev Assistant', 'Code Reviewer', 'Tester', 'Docs Writer'])
      await expect(page.getByRole('combobox', { name: `Permission for ${name}` })).toHaveText(
        /Read-only/,
      );
    // one click applies the template's suggestions; it's still the user's choice and undoable
    const review = page.getByRole('region', { name: 'Review permissions' });
    await review.getByRole('button', { name: 'Use template suggestions' }).click();
    await expect(page.getByRole('combobox', { name: 'Permission for Dev Assistant' })).toHaveText(
      /Assisted/,
    );
    await expect(review.getByRole('status')).toContainText('You raised: Dev Assistant, Tester');
    await review.getByRole('button', { name: 'Back to Read-only' }).click();
    await expect(page.getByRole('combobox', { name: 'Permission for Dev Assistant' })).toHaveText(
      /Read-only/,
    );
    await page.getByRole('button', { name: 'furniture-shop', exact: true }).click();
    await page.getByRole('button', { name: 'Use this folder' }).click();
    const access = page.getByRole('list', { name: 'Folder access in furniture-shop' });
    await expect(access.getByText('None · protected')).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
    await install.click();

    // lands in the first task's session, which runs
    await expect(page).toHaveURL(/\/tasks\/T-1$/);
    await expect(h1(page)).toContainText('T-1');
    const log = page.getByRole('list', { name: 'Conversation' });
    await expect(log.locator('[data-kind=tool]').first()).toBeVisible({ timeout: 15_000 });

    // the team is installed Read-only
    await page.goto('/agents');
    const table = page.getByRole('table', { name: 'Agents' });
    await expect(table.getByRole('row')).toHaveCount(5);
    await expect(table.getByText('Read-only', { exact: true })).toHaveCount(4);
    expect(errors).toEqual([]);
  });

  test('first-run empty states offer the next step', async ({ page }) => {
    await page.goto('/onboarding?fresh=1');
    await page.getByLabel('Email for your Orqivo account').fill('new@example.com');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByLabel('Anthropic API key').fill(KEY);
    await page.getByRole('button', { name: 'Verify' }).click();
    await expect(
      page.getByRole('list', { name: 'System check results' }).locator('[data-state=ok]'),
    ).toHaveCount(4);
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: /Skip, I’ll set up myself/ }).click();
    await expect(h1(page)).toHaveText('Home');

    await page.goto('/agents');
    await expect(page.getByText('No agents yet')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Browse templates' })).toBeVisible();
    await page.goto('/tasks');
    await expect(page.getByRole('button', { name: 'Ask an agent' })).toBeVisible();
    await page.goto('/workspaces');
    await expect(page.getByText('No workspaces yet')).toBeVisible();
    // axe on the empty state and the open dialog, before any toast: a toast that is animating in
    // (or stacked behind another) is mid-opacity, which axe reports as low contrast.
    expect(await seriousViolations(page)).toEqual([]);
    await page.getByRole('button', { name: 'Add folder' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add folder' });
    await dialog.getByRole('button', { name: 'blog', exact: true }).click();
    expect(await seriousViolations(page)).toEqual([]);
    await dialog.getByRole('button', { name: 'Add folder' }).click();
    await expect(page.getByText('blog added')).toBeVisible();
  });
});
