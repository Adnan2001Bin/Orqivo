// F03 · Stop all (shell part, C04): confirm → running mock tasks become Cancelled.
// C08 extends this from the Session page. Runs in CI only on the owner's machine (specs/TESTING.md).
import { expect, test, type Page } from '@playwright/test';

const Q = '?speed=instant&seed=1&reset=1';

async function openStatusBar(page: Page) {
  await page.goto('/' + Q);
  await expect(page.getByRole('heading', { level: 1, name: 'Home' })).toBeVisible();
  const status = page.getByRole('contentinfo', { name: 'Status bar' });
  // seed: T-140 is running; T-142 / T-141 wait for approval
  await expect(status).toContainText(/[1-9]\d* running/);
  return status;
}

test.describe('F03 stop all (shell)', () => {
  test('Stop all → confirm (uncommitted changes) → every active task is cancelled', async ({
    page,
  }) => {
    const status = await openStatusBar(page);
    await page.getByRole('button', { name: 'Stop all' }).click();

    const dialog = page.getByRole('dialog', { name: 'Stop all agents?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('list', { name: 'Uncommitted changes' })).toContainText(
      /uncommitted/,
    );
    await dialog.getByRole('button', { name: 'Stop all' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText(/Stopped \d+ tasks?/)).toBeVisible();
    await expect(status).toContainText('0 running');
    await expect(status).toContainText('0 need you');

    // the mock agrees: the dev playground lists the seed tasks as Cancelled
    await page.goto('/dev/mock?speed=instant');
    const tasks = page.getByRole('list', { name: 'Tasks' });
    await tasks.getByText('T-140').click();
    await expect(
      page.getByLabel('Task T-140').getByText('Cancelled', { exact: true }),
    ).toBeVisible();
  });

  test('Ctrl+Shift+. opens the same confirm; Keep running stops nothing', async ({ page }) => {
    const status = await openStatusBar(page);
    await page.keyboard.press('Control+Shift+Period');
    const dialog = page.getByRole('dialog', { name: 'Stop all agents?' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Keep running' }).click();
    await expect(dialog).toBeHidden();
    await expect(status).toContainText(/[1-9]\d* running/);
  });

  test('the palette runs Stop all too', async ({ page }) => {
    await openStatusBar(page);
    await page.keyboard.press('Control+k');
    await page.keyboard.type('Stop all');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Stop all agents?' })).toBeVisible();
  });
});
