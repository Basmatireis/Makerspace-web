import { expect, test } from '@playwright/test';

for (const path of [
  '/',
  '/kalender',
  '/geraete',
  '/geraete/muse-a3',
  '/material',
  '/aktuelles',
  '/aktuelles/last-minute',
  '/mitmachen',
  '/anmelden',
  '/en/calendar',
])
  test(`${path} fits the screen and reports no error`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });

test('the menu opens on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto('/');
  await page.getByRole('button', { name: 'Menü' }).click();
  await page.getByRole('link', { name: 'Kalender', exact: true }).click();
  await expect(page).toHaveURL('/kalender');
});
