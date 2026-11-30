// F00 · Smoke: the app loads into the shell and axe passes on Home (C01; Home moved into the C04 shell).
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
  test('loads the Orqivo shell without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle(/Orqivo/);
    await expect(
      page.getByRole('main').getByRole('heading', { level: 1, name: 'Home' }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('has no serious or critical axe violations (light)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });

  test('has no serious or critical axe violations (dark)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
});

test.describe('F00 smoke · mock backend (C03)', () => {
  test('URL hooks run a scenario deterministically on the mock playground', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto('/dev/mock?scenario=s3&speed=instant&seed=1&reset=1');
    const tasks = page.getByRole('list', { name: 'Tasks' });
    await expect(tasks.getByText('T-142')).toBeVisible();
    // S3 creates T-143 (File Organizer) and fails on the read-only Downloads folder
    await tasks.getByText('T-143').click();
    const detail = page.getByLabel('Task T-143');
    await expect(detail.getByText('Failed', { exact: true })).toBeVisible();
    await expect(
      detail.getByText(/Permission denied: Downloads is read-only/).first(),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
});
