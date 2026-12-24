import { expect, test, type Page } from '@playwright/test';

const event = (n: number) => `/events/${String(n).padStart(43, 'E')}`;
const CODE = '123456';

async function details(page: Page) {
  await page.getByLabel('Vorname').fill('Lena');
  await page.getByLabel('Nachname').fill('Beispiel');
  await page.getByLabel('E-Mail').fill('lena@example.org');
  await page.getByRole('button', { name: 'Code schicken' }).click();
}

test('events lead from the overview and the calendar to their page', async ({ page }) => {
  await page.goto('/events');
  await expect(page.locator('main')).toContainText('Schon vorbei');
  await page.getByRole('link', { name: /Stick-Workshop/ }).click();
  await expect(page).toHaveURL(event(3));
  await expect(page.locator('main')).toContainText('Bild wird Stickmuster');
  await page.getByRole('link', { name: 'Im Kalender zeigen' }).click();
  await expect(page.locator('.kwo')).toContainText('Stick-Workshop');
  await page.getByRole('link', { name: 'Zum Event' }).click();
  await expect(page).toHaveURL(event(3));
});

test('a visitor signs up with a code and cancels with the private link', async ({ page }) => {
  await page.goto(event(3));
  await expect(page.locator('main')).toContainText('3 Plätze frei');
  await page.getByRole('link', { name: 'Platz sichern' }).click();
  await details(page);
  // The header does not cover the form.
  const [header, form] = await Promise.all([
    page.locator('header.top').boundingBox(),
    page.locator('#platz').boundingBox(),
  ]);
  expect(form!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 1);
  await page.getByLabel('Code aus der E-Mail').fill('000000');
  await page.getByRole('button', { name: 'Platz sichern' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Code aus der E-Mail').fill(CODE);
  await page.getByRole('button', { name: 'Platz sichern' }).click();
  await expect(page.getByRole('heading', { name: 'Du bist dabei' })).toBeVisible();
  const link = await page.getByRole('link', { name: 'Dein privater Link zum Absagen' }).getAttribute('href');
  await page.goto(event(3));
  await expect(page.locator('main')).toContainText('2 Plätze frei');
  await page.goto(link!);
  await page.getByRole('button', { name: 'Platz absagen' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Abgesagt');
  await page.goto(event(3));
  await expect(page.locator('main')).toContainText('3 Plätze frei');
});

test('links from the mails of Core open the page for cancelling', async ({ page }) => {
  await page.goto(`/events/signup/manage#token=${'x'.repeat(43)}`);
  await expect(page).toHaveURL(/\/events\/absagen\?hilfe/);
  await page.getByRole('button', { name: 'Platz absagen' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Link ungültig');
});

test('the file of an event comes from this website', async ({ page }) => {
  await page.goto(event(3));
  const link = page.getByRole('link', { name: /motiv-vor\.pdf/ });
  const file = await page.request.get((await link.getAttribute('href'))!);
  expect(file.headers()['content-disposition']).toContain('attachment');
});

test('an event that does not exist answers 404', async ({ page }) => {
  expect((await page.goto(event(9)))?.status()).toBe(404);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('signing up without a name, and helping with one', async ({ page }) => {
    await page.goto(event(5));
    await page.getByRole('link', { name: 'Platz sichern' }).click();
    await page.getByRole('link', { name: 'Anonym' }).click();
    await page.getByRole('button', { name: 'Platz sichern' }).click();
    await expect(page.getByRole('heading', { name: 'Du bist dabei' })).toBeVisible();
    await page.goto(event(2));
    await page.getByRole('link', { name: 'Mithelfen' }).first().click();
    await details(page);
    await page.getByLabel('Code aus der E-Mail').fill(CODE);
    await page.getByRole('button', { name: 'Mithelfen' }).click();
    await expect(page.getByRole('heading', { name: 'Du bist dabei' })).toBeVisible();
  });
});
