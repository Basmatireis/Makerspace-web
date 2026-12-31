import { expect, test } from '@playwright/test';
import { quietUrl } from '../../playwright.config';

for (const path of [
  '/',
  '/kalender',
  '/geraete',
  '/geraete/muse-a3',
  '/material',
  '/kalender?tag=2027-01-13',
  '/kalender?was=fraesen',
  '/events',
  `${quietUrl}/events`,
  `/events/${'2'.padStart(43, 'E')}`,
  `/events/${'5'.padStart(43, 'E')}`,
  '/events/absagen',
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

test('boxes fill every row, whatever their number', async ({ page }) => {
  await page.goto('/');
  for (const width of [390, 900, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const gaps = await page.evaluate(() => {
      const found: string[] = [];
      for (const name of ['termine', 'live', 'kategorien', 'evheim']) {
        const box = document.querySelector<HTMLElement>(`.${name}`)!;
        const first = box.firstElementChild!;
        for (let count = 1; count <= 10; count++) {
          box.replaceChildren(...Array.from({ length: count }, () => first.cloneNode(true)));
          const free = new Map<number, number>();
          for (const item of box.children) {
            const { top, right } = item.getBoundingClientRect();
            free.set(top, box.getBoundingClientRect().right - right);
          }
          if ([...free.values()].some((space) => space > 3)) found.push(`${count} in .${name}`);
        }
      }
      return found;
    });
    expect(gaps, `at ${width} px`).toEqual([]);
    await page.reload();
  }
});

test('the next Open Day leads to its day on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto('/kalender');
  await page.getByRole('link', { name: 'Im Kalender zeigen' }).click();
  await expect(page).toHaveURL(/tag=2027-01-07/);
  await expect(page.locator('#t-2027-01-07')).toBeInViewport();
});

test('the page for signing in keeps its size from step to step', async ({ page, isMobile }) => {
  test.skip(isMobile);
  for (const width of [900, 1280, 1720]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/anmelden');
    await page.evaluate(() => document.fonts.ready);
    const sizes = () =>
      page.evaluate(() =>
        ['.lwahl', '.lteam', '.lteam canvas', '.lteam h2'].map((name) => {
          const { top, width, height } = document.querySelector(name)!.getBoundingClientRect();
          return [top + scrollY, width, height];
        }),
      );
    const before = await sizes();
    await page.getByRole('link', { name: 'Neu hier' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Neu hier?');
    expect(await sizes()).toEqual(before);
    await page.goto('/anmelden?gesendet');
    await expect(page.getByRole('status')).toHaveText('Schau in deine Mails');
    await page.evaluate(() => document.fonts.ready);
    expect(await sizes()).toEqual(before);
  }
});
