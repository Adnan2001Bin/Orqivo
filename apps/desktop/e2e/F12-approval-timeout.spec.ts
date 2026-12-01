// F12 · An unanswered approval auto-denies after the timeout (C09). Uses the dev panel's
// “Skip ahead” to jump the virtual clock. CI only.
import { expect, test } from '@playwright/test';

test('F12 approval timeout auto-denies', async ({ page }) => {
  await page.goto('/inbox/A-4?seed=1&reset=1&speed=instant');
  const details = page.getByRole('region', { name: 'Details' });
  await expect(details.getByTestId('countdown')).toHaveText(/^2[23]h \d+m$/);

  await page.keyboard.press('Control+Shift+D');
  const panel = page.getByRole('complementary', { name: 'Dev panel' });
  const skip = panel.getByRole('button', { name: 'Skip ahead' });
  // each click jumps to the next timer; A-4 (23h) expires before the other seeded approvals (24h)
  for (let i = 0; i < 10; i++) {
    if (await details.getByRole('status').isVisible()) break;
    await skip.click();
  }
  await expect(details.getByRole('status')).toContainText('Expired: auto-denied');
  await expect(details.getByRole('status')).toContainText('after the timeout with no answer');
});
