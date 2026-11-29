// F20 (C02 part) · Visual baselines for the /dev/ui gallery: Phoenix dark, Phoenix light, Classic dark.
// Baselines are Linux screenshots made in CI (the owner's machine never runs Playwright). When a
// baseline is missing, CI writes it, uploads it as the `visual-baselines` artifact and fails, so
// it gets reviewed and committed. See specs/TESTING.md.
import { expect, test } from '@playwright/test';

const THEMES = [
  ['phoenix-dark', { skin: 'phoenix', mode: 'dark' }, 'dark'],
  ['phoenix-light', { skin: 'phoenix', mode: 'light' }, 'light'],
  ['classic-dark', { skin: 'classic', mode: 'dark' }, 'dark'],
] as const;

test.use({ viewport: { width: 1440, height: 900 } });

for (const [name, theme, scheme] of THEMES) {
  test(`gallery · ${name}`, async ({ page }) => {
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [
      'orqivo.theme',
      JSON.stringify(theme),
    ] as const);
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('/dev/ui');
    await expect(page.getByRole('heading', { level: 1, name: /UI gallery/i })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    // charts are responsive: wait until Recharts has drawn its bars
    await expect(page.locator('.recharts-bar-rectangle').first()).toBeVisible();
    await expect(page).toHaveScreenshot(`gallery-${name}.png`, {
      fullPage: true,
      animations: 'disabled',
      maxDiffPixelRatio: 0.01,
    });
  });
}
