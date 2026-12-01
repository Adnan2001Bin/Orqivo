// F10 · Session: deny with note; cancel; retry (C08). Runs in CI only.
import { expect, test } from '@playwright/test';

test.describe('F10 deny, stop, retry', () => {
  test('Deny with a note → the agent adapts and changes nothing', async ({ page }) => {
    await page.goto('/tasks/T-143?seed=1&reset=1&speed=instant&scenario=s1');
    await page
      .getByRole('region', { name: 'Agent question' })
      .getByRole('button', { name: /Checkout first/ })
      .click();
    const approval = page.getByRole('region', { name: /^Approval: / });
    await approval.getByRole('button', { name: 'Deny' }).click();
    await approval.getByRole('textbox', { name: /Tell the agent why/ }).fill('Not this week');
    await approval.getByRole('button', { name: 'Deny with note' }).click();

    const log = page.getByRole('list', { name: 'Conversation' });
    await expect(log).toContainText('You said: “Not this week”');
    await expect(page.getByRole('region', { name: 'Report' })).toContainText(
      'No files were changed',
    );
    await expect(page.getByRole('complementary', { name: 'Changes' })).toContainText(
      'This run changed no files.',
    );
  });

  test('Stop → Cancelled; Retry → a new run opens', async ({ page }) => {
    // 1× speed so the run is still going when we press Stop
    await page.goto('/tasks/T-143?seed=1&reset=1&scenario=s1');
    await expect(page.getByRole('heading', { level: 1, name: /^T-143 · / })).toBeVisible();
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await expect(page.getByRole('list', { name: 'Conversation' })).toContainText('Stopped by you');
    await expect(
      page
        .getByRole('region', { name: 'Session' })
        .locator('[data-slot=chip][data-status]')
        .first(),
    ).toHaveText('Cancelled');

    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page).toHaveURL(/\/tasks\/T-144/);
    await expect(page.getByRole('heading', { level: 1, name: /^T-144 · / })).toBeVisible();
  });
});
