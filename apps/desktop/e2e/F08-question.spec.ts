// F08 · Session: answer an agent question (C08). Runs in CI only (specs/TESTING.md).
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('F08 agent question', () => {
  test('S1 asks a question → picking option 1 continues the run', async ({ page }) => {
    await page.goto('/tasks/T-143?seed=1&reset=1&speed=instant&scenario=s1');
    await expect(page.getByRole('heading', { level: 1, name: /^T-143 · / })).toBeVisible();
    const card = page.getByRole('region', { name: 'Agent question' });
    await expect(card).toContainText('Should I focus on the checkout flow first');
    await expect(card.getByRole('button', { name: /Checkout first/ })).toContainText('Recommended');
    await expect(page.getByRole('region', { name: 'Plan' })).toContainText('Plan 2/7');

    await card.getByRole('button', { name: /Checkout first/ }).click();
    await expect(card).toContainText('You answered: Checkout first');
    // the run goes on to its next step: an approval for the edit
    await expect(page.getByRole('region', { name: /^Approval: / })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Plan' })).toContainText('Plan 3/7');
  });

  test('the session has no serious a11y violations', async ({ page }) => {
    await page.goto('/tasks/T-143?seed=1&reset=1&speed=instant&scenario=s1');
    await expect(page.getByRole('region', { name: 'Agent question' })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
    expect(bad).toEqual([]);
  });
});
