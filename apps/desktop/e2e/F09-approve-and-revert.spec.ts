// F09 · Session: approve an edit → change listed → revert (C08). Runs in CI only.
import { expect, test } from '@playwright/test';

test('F09 approve → files in Changes → Revert removes one, Revert all the rest', async ({
  page,
}) => {
  await page.goto('/tasks/T-143?seed=1&reset=1&speed=instant&scenario=s1');
  await page
    .getByRole('region', { name: 'Agent question' })
    .getByRole('button', { name: /Checkout first/ })
    .click();
  const approval = page.getByRole('region', { name: /^Approval: / });
  await expect(approval.getByLabel('Diff of src/checkout/Checkout.tsx')).toBeVisible();
  await approval.getByRole('button', { name: 'Approve' }).click();

  await expect(page.getByRole('region', { name: 'Report' })).toBeVisible();
  const files = page.getByRole('list', { name: 'Changed files' });
  await expect(files.getByRole('listitem')).toHaveCount(3);
  await files.getByRole('button', { name: 'Revert src/lib/price.ts' }).click();
  await expect(files.getByRole('listitem')).toHaveCount(2);
  await expect(files).not.toContainText('src/lib/price.ts ');

  await page.getByRole('button', { name: 'Revert all' }).click();
  await page
    .getByRole('dialog', { name: /Revert all 2 files/ })
    .getByRole('button', { name: 'Revert all' })
    .click();
  await expect(page.getByRole('complementary', { name: 'Changes' })).toContainText(
    'This run changed no files.',
  );
});
