// F05 · Create a task from Home → its session opens and streams (C06 Home part; C08 extends it).
// Runs in CI only on the owner's machine (specs/TESTING.md).
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('F05 home → session', () => {
  test('Enter in the composer starts a task and opens its streaming session', async ({ page }) => {
    await page.goto('/?seed=1&reset=1');
    await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
    // the composer picks the first agent once agents load
    await expect(page.getByRole('combobox', { name: 'Agent' })).not.toHaveText('Agent');

    const box = page.getByRole('textbox', { name: 'What should your agent do?' });
    await box.fill('Summarize the checkout flow');
    await box.press('Enter');

    await expect(page).toHaveURL(/\/tasks\/T-\d+$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Summarize the checkout flow',
    );
    // C08: the full session (conversation, plan, changes) streams the run
    const log = page.getByRole('list', { name: 'Conversation' });
    await expect(log.locator('[data-kind=user]').first()).toContainText(
      'Summarize the checkout flow',
    );
    // events keep arriving at 1× speed: tool calls follow the first message
    await expect(log.locator('[data-kind=tool]').first()).toContainText('Glob', {
      timeout: 15_000,
    });
    await expect(page.getByRole('complementary', { name: 'Changes' })).toBeVisible();
  });

  test('Home control center: KPI links filter Tasks; live feed shows S2', async ({ page }) => {
    // 1× speed: S2's events arrive after the feed is listening
    await page.goto('/?seed=1&reset=1&scenario=s2');
    await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
    const feed = page.getByRole('list', { name: 'Live activity' });
    await expect(feed.locator('[data-live]').first()).toBeVisible({ timeout: 15_000 });
    await expect(feed).toContainText('Tester');

    await page
      .getByRole('region', { name: 'Headline numbers' })
      .getByRole('link', { name: /^Failed/ })
      .click();
    await expect(page).toHaveURL(/\/tasks\?status=failed/);
    await expect(page.getByRole('region', { name: /^Failed/ })).toBeVisible();
    await expect(page.getByRole('region', { name: /^Running/ })).toHaveCount(0);
  });

  for (const scheme of ['dark', 'light'] as const) {
    test(`Home has no serious a11y violations (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/?speed=instant&seed=1&reset=1');
      await expect(page.getByRole('table', { name: 'Active agents' })).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
      expect(bad).toEqual([]);
    });
  }
});
