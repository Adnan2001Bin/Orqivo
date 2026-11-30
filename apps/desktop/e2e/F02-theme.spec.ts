// F02 · Theme: style / mode / accent / overrides change live and persist (C02 part: /dev/ui gallery;
// C04 part: Settings › Appearance persists across reload). Also: axe on the gallery in Phoenix dark, Phoenix light, Classic dark.
// Runs in CI only on the owner's machine (see specs/TESTING.md).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const THEME_KEY = 'orqivo.theme';

async function seriousViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map(
      (v) =>
        `${v.id}: ${v.help} (${v.nodes.length} nodes) ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .join(' | ')}`,
    );
}

const bodyBg = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const cssVar = (page: Page, name: string) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);

async function openGallery(page: Page) {
  await page.goto('/dev/ui');
  await expect(page.getByRole('heading', { level: 1, name: /UI gallery/i })).toBeVisible();
}

test.describe('F02 theme', () => {
  test('defaults: Phoenix, follows the system, neon accent, parts from style', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await openGallery(page);
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-skin', 'phoenix');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(html).toHaveAttribute('data-font', 'wide');
    await expect(html).toHaveAttribute('data-radius', 'pill');
    await expect(html).toHaveAttribute('data-fx', 'glow');
    await expect(html).toHaveAttribute('data-case', 'upper');
    await expect(html).toHaveAttribute('data-accent-hue', 'green');
    expect(await bodyBg(page)).toBe('rgb(14, 15, 17)'); // Phoenix dark #0e0f11
    expect(await cssVar(page, '--orq-accent')).toBe('#3ddc84');

    // follow system: the OS switches to light → the app follows
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).toHaveAttribute('data-theme', 'light');
    expect(await bodyBg(page)).toBe('rgb(232, 231, 227)'); // Phoenix light #e8e7e3
  });

  test('style, mode, accent and overrides restyle live and persist after reload', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await openGallery(page);
    const html = page.locator('html');

    await page.getByRole('radio', { name: 'Classic', exact: true }).click();
    await expect(html).toHaveAttribute('data-skin', 'classic');
    await expect(html).toHaveAttribute('data-font', 'inter');
    await expect(html).toHaveAttribute('data-radius', 'soft');
    await expect(html).toHaveAttribute('data-fx', 'flat');
    await expect(html).toHaveAttribute('data-case', 'sentence');
    expect(await bodyBg(page)).toBe('rgb(14, 17, 23)'); // Classic dark #0e1117

    await page.getByRole('radio', { name: 'Light', exact: true }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    expect(await bodyBg(page)).toBe('rgb(246, 247, 249)'); // Classic light #f6f7f9

    await page.getByRole('radio', { name: 'Violet', exact: true }).click();
    expect(await cssVar(page, '--orq-accent')).toBe('#7c5cff');
    await expect(html).not.toHaveAttribute('data-accent-hue');
    const primary = page.getByRole('button', { name: 'New task' });
    await expect(primary).toHaveCSS('background-color', 'rgb(124, 92, 255)');

    await page.getByRole('radio', { name: 'Sharp', exact: true }).click();
    await expect(html).toHaveAttribute('data-radius', 'sharp');
    await expect(primary).toHaveCSS('border-top-left-radius', '3px');

    await page.reload();
    await expect(html).toHaveAttribute('data-skin', 'classic');
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(html).toHaveAttribute('data-radius', 'sharp');
    expect(await cssVar(page, '--orq-accent')).toBe('#7c5cff');
    const saved = await page.evaluate((k) => localStorage.getItem(k), THEME_KEY);
    expect(JSON.parse(saved ?? '{}')).toMatchObject({
      skin: 'classic',
      mode: 'light',
      accent: 'violet',
      radius: 'sharp',
    });

    await page.getByRole('button', { name: /Reset to defaults/ }).click();
    await expect(html).toHaveAttribute('data-skin', 'phoenix');
    await expect(html).toHaveAttribute('data-theme', 'dark');
  });

  for (const [name, theme, scheme] of [
    ['Phoenix dark', { skin: 'phoenix', mode: 'dark' }, 'dark'],
    ['Phoenix light', { skin: 'phoenix', mode: 'light' }, 'light'],
    ['Classic dark', { skin: 'classic', mode: 'dark' }, 'dark'],
  ] as const) {
    test(`gallery has no serious or critical axe violations (${name})`, async ({ page }) => {
      await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [
        THEME_KEY,
        JSON.stringify(theme),
      ] as const);
      await page.emulateMedia({ colorScheme: scheme });
      await openGallery(page);
      expect(await seriousViolations(page)).toEqual([]);
    });
  }

  test('gallery loads without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));
    await openGallery(page);
    expect(errors).toEqual([]);
  });
});

test.describe('F02 theme · Settings › Appearance (C04)', () => {
  test('theme changes in Settings › Appearance apply live and persist across reload', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/settings/appearance?speed=instant&reset=1');
    await expect(page.getByRole('heading', { level: 2, name: 'Appearance' })).toBeVisible();
    const html = page.locator('html');

    await page.getByRole('radio', { name: 'Classic', exact: true }).click();
    await page.getByRole('radio', { name: 'Light', exact: true }).click();
    await page.getByRole('radio', { name: 'Violet', exact: true }).click();
    await page.getByRole('radio', { name: 'Sharp', exact: true }).click();
    await expect(html).toHaveAttribute('data-skin', 'classic');
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(html).toHaveAttribute('data-radius', 'sharp');
    expect(await cssVar(page, '--orq-accent')).toBe('#7c5cff');
    // the sidebar's primary button follows the accent
    await expect(
      page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: /New task/ }),
    ).toHaveCSS('background-color', 'rgb(124, 92, 255)');

    // saved in the settings store behind OrqivoClient too (the mock keeps it in localStorage)
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('orqivo.mock.v1') ?? ''))
      .toContain('"skin":"classic"');

    // reload without ?reset so the mock keeps its data
    await page.goto('/settings/appearance?speed=instant');
    await expect(page.getByRole('heading', { level: 2, name: 'Appearance' })).toBeVisible();
    await expect(html).toHaveAttribute('data-skin', 'classic');
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(html).toHaveAttribute('data-radius', 'sharp');
    expect(await cssVar(page, '--orq-accent')).toBe('#7c5cff');
    await expect(page.getByRole('radio', { name: 'Classic', exact: true })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('Settings › Appearance has no serious or critical axe violations', async ({ page }) => {
    await page.goto('/settings/appearance?speed=instant&reset=1');
    await expect(page.getByRole('heading', { level: 2, name: 'Appearance' })).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
});
