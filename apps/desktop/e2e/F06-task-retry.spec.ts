// F06 · Failed task → detail → fix → Retry → Running (C06). Runs in CI only (specs/TESTING.md).
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('F06 failed task → retry', () => {
  test('S3: why it failed → grant write access → Retry → Running → Completed', async ({ page }) => {
    await page.goto('/tasks?seed=1&reset=1&speed=instant&scenario=s3');
    await expect(page.getByRole('heading', { level: 1, name: 'Tasks' })).toBeVisible();

    // the S3 run fails by policy and lands in the Failed group
    const failed = page.getByRole('region', { name: /^Failed/ });
    const row = failed.getByRole('button', { name: /Sort Downloads folder/ }).first();
    await expect(row).toBeVisible();
    await row.click();

    // the drawer is named by its title, e.g. “T-143 · Sort Downloads folder”
    const sheet = page.getByRole('dialog', { name: /^T-\d+ · Sort Downloads folder$/ });
    await expect(sheet).toBeVisible();
    const why = sheet.getByRole('region', { name: 'Why it failed' });
    await expect(why).toContainText('read-only');
    await expect(sheet.getByRole('region', { name: 'Timeline' })).toContainText(
      'Blocked by policy',
    );

    await why.getByRole('button', { name: 'Grant write access to Downloads' }).click();
    await expect(why).toContainText('Write access to Downloads granted');

    const before = await sheet.getAttribute('data-task-id');
    await sheet.getByRole('button', { name: 'Retry' }).click();
    // the drawer switches to the new run
    const retried = page.getByRole('dialog');
    await expect(retried).not.toHaveAttribute('data-task-id', before ?? '');
    await expect(page.getByText(/T-\d+ started/)).toBeVisible();
    await expect(retried.locator('[data-slot=chip][data-status]').first()).toHaveText(
      /Running|Completed/,
    );
    await expect(retried.locator('[data-slot=chip][data-status]').first()).toHaveText('Completed');
    await expect(retried.getByRole('list', { name: 'Changed files' })).toContainText(
      'Downloads/2026-11',
    );
  });

  test('Tasks + detail drawer have no serious a11y violations', async ({ page }) => {
    await page.goto('/tasks?task=T-138&seed=1&reset=1&speed=instant');
    await expect(page.getByRole('region', { name: 'Why it failed' })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
    expect(bad).toEqual([]);
  });

  test('Export CSV downloads the filtered list', async ({ page }) => {
    await page.goto('/tasks?status=failed&seed=1&reset=1&speed=instant');
    await expect(page.getByRole('region', { name: /^Failed/ })).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export CSV' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^orqivo-tasks-\d{4}-\d{2}-\d{2}\.csv$/);
  });
});
