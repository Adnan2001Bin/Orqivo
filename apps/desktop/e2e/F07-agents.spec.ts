// F07 · Create / edit / delete an agent (C07). Runs in CI only (specs/TESTING.md).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function noSeriousA11y(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const bad = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(bad).toEqual([]);
}

test.describe('F07 agents', () => {
  test('create → row with the chosen permission → edit persists → delete removes it', async ({
    page,
  }) => {
    await page.goto('/agents?seed=1&reset=1&speed=instant');
    await expect(page.getByRole('heading', { level: 1, name: 'Agents' })).toBeVisible();
    const table = page.getByRole('table', { name: 'Agents' });
    await expect(table.getByRole('row')).toHaveCount(7);

    await page.getByRole('link', { name: 'New agent' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'New agent' })).toBeVisible();

    // no name → blocked
    await page.getByRole('button', { name: 'Create agent' }).click();
    await expect(page.getByRole('textbox', { name: 'Name' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );

    await page.getByRole('textbox', { name: 'Name' }).fill('Docs Helper');
    await page.getByRole('textbox', { name: 'Role' }).fill('Explains code');
    await page.getByRole('button', { name: 'E-commerce', exact: true }).click();
    await page.getByRole('tab', { name: 'Permissions' }).click();
    await expect(page.getByRole('radio', { name: /Read-only/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await page.getByRole('radio', { name: /Assisted/ }).click();
    await page.getByRole('button', { name: 'Create agent' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Docs Helper' })).toBeVisible();

    // edit, save, reload: still there
    await page.getByRole('tab', { name: 'Profile' }).click();
    await page.getByRole('textbox', { name: 'Role' }).fill('Answers questions about the code');
    await page.getByRole('button', { name: 'Save agent' }).click();
    await expect(page.getByText('Agent saved')).toBeVisible();
    await page.reload();
    await page.getByRole('tab', { name: 'Profile' }).click();
    await expect(page.getByRole('textbox', { name: 'Role' })).toHaveValue(
      'Answers questions about the code',
    );

    // the table row shows the chosen permission chip
    await page.goto('/agents');
    const row = table.getByRole('row', { name: /Docs Helper/ });
    await expect(row.locator('[data-permission]')).toHaveText('Assisted');

    // delete with a confirm
    await row.getByRole('button', { name: 'Actions for Docs Helper' }).click();
    await page.getByRole('menuitem', { name: /Delete/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Delete Docs Helper?' });
    await dialog.getByRole('button', { name: 'Delete agent' }).click();
    await expect(table.getByRole('row', { name: /Docs Helper/ })).toHaveCount(0);
    await expect(table.getByRole('row')).toHaveCount(7);
  });

  test('protected paths are locked; the test panel runs a read-only sandbox', async ({ page }) => {
    await page.goto('/agents/dev-assistant?tab=access&seed=1&reset=1&speed=instant');
    const tree = page.getByRole('list', { name: 'Folder access in E-commerce' });
    await expect(tree.locator('[data-path=".env"]')).toContainText('None · protected');
    await expect(tree.locator('[data-path=".env"]').getByRole('radio')).toHaveCount(0);

    await page.getByRole('textbox', { name: 'Test prompt' }).fill('Fix the checkout total');
    await page.getByRole('button', { name: 'Run' }).click();
    const run = page.getByRole('list', { name: 'Test run' });
    await expect(run).toContainText('Blocked: test runs are read-only');
    await expect(run).toContainText('As Assisted, a real run would ask you first');
  });

  test('Agents table and builder have no serious a11y violations', async ({ page }) => {
    await page.goto('/agents?seed=1&reset=1&speed=instant');
    await expect(page.getByRole('table', { name: 'Agents' }).getByRole('row')).toHaveCount(7);
    await noSeriousA11y(page);
    for (const tab of ['profile', 'access', 'permissions']) {
      await page.goto(`/agents/dev-assistant?tab=${tab}`);
      await expect(page.getByRole('heading', { level: 1, name: 'Dev Assistant' })).toBeVisible();
      await expect(page.getByRole('tabpanel')).toBeVisible();
      await noSeriousA11y(page);
    }
  });
});
