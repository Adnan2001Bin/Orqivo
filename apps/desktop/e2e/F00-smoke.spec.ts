// F00 · Smoke: the app loads and axe passes on the placeholder (chunk C01).
// Runs in CI only on the owner's machine (see specs/TESTING.md).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function seriousViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`);
}

test.describe('F00 smoke', () => {
  test('loads the Orqivo placeholder without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle(/Orqivo/);
    await expect(
      page.getByRole('main').getByRole('heading', { level: 1, name: 'Orqivo' }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('has no serious or critical axe violations (light)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Orqivo' })).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });

  test('has no serious or critical axe violations (dark)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Orqivo' })).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
});
