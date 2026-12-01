// F11 · Inbox: approving resumes the waiting session; Always allow saves a rule (C09). CI only.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const Q = '?seed=1&reset=1&speed=instant';

test('F11 approve in the Inbox → the session resumes and finishes', async ({ page }) => {
  // S1 asks a question first: answer it from the Inbox too
  await page.goto(`/inbox${Q}&scenario=s1`);
  const items = page.getByRole('navigation', { name: 'Inbox items' });
  const details = page.getByRole('region', { name: 'Details' });

  await items.getByRole('link', { name: /has a question/ }).click();
  await details
    .getByRole('region', { name: 'Agent question' })
    .getByRole('button', { name: /Checkout first/ })
    .click();

  // its approval arrives in the Inbox; approve it there
  const approval = items.getByRole('link', { name: /Edit 2 files in \/src and add a test/ });
  await approval.click();
  await expect(details.getByLabel('Diff of src/checkout/Checkout.tsx')).toBeVisible();
  await details.getByRole('button', { name: /^Approve/ }).click();
  // the Inbox moves on to the next open item; wait for that before going back
  await expect(details.getByRole('heading', { level: 2 })).not.toContainText('add a test');

  // the session resumed and finished with its report (navigate in-app: a reload ends live runs)
  await approval.click();
  await expect(details.getByRole('status')).toContainText('Approved');
  await details.getByRole('link', { name: /Open session/ }).click();
  await expect(page).toHaveURL(/\/tasks\/T-143/);
  await expect(page.getByRole('region', { name: 'Report' })).toBeVisible();
});

test('F11 Always allow creates a rule; keyboard triage works', async ({ page }) => {
  await page.goto(`/inbox/A-2${Q}`);
  const details = page.getByRole('region', { name: 'Details' });
  await expect(details.getByRole('heading', { level: 2, name: /Run: npm test/ })).toBeVisible();
  await page.keyboard.press('s');
  // moves to the next pending approval; go back to see the rule
  await expect(details.getByRole('heading', { level: 2, name: /Post message/ })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Inbox items' })
    .getByRole('link', { name: /Run: npm test/ })
    .click();
  await expect(details).toContainText('Rule saved: Always allow the command npm test');

  // D → note → deny
  await page.goto(`/inbox/A-3${Q.replace('&reset=1', '')}`);
  await expect(details.getByRole('heading', { level: 2, name: /Post message/ })).toBeVisible();
  await page.keyboard.press('d');
  await expect(details.getByLabel('Tell the agent why (optional)')).toBeFocused();
  await page.keyboard.type('Not this week');
  await details.getByRole('button', { name: 'Deny with note' }).click();
  await expect(details.getByRole('heading', { level: 2, name: /Delete 14 files/ })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Inbox items' })
    .getByRole('link', { name: /Post message/ })
    .click();
  await expect(details).toContainText('“Not this week”');
});

test('F11 Inbox has no serious axe violations (dark + light)', async ({ page }) => {
  for (const mode of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme: mode });
    await page.goto(`/inbox/A-1${Q}`);
    await expect(page.getByLabel('Diff of src/checkout/Checkout.tsx')).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
    expect(serious, mode).toEqual([]);
  }
});
