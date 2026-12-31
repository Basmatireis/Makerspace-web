import { expect, test, type Page } from '@playwright/test';
import { quietUrl } from '../../playwright.config';

const event = (n: number) => `/events/${String(n).padStart(43, 'E')}`;
const CODE = '123456';

async function details(page: Page, email = 'neu@example.org') {
  await page.getByLabel('Vorname').fill('Lena');
  await page.getByLabel('Nachname').fill('Beispiel');
  await page.getByLabel('E-Mail').fill(email);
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

test('without a coming event the overview leads to the Open Day and the meeting', async ({ page }) => {
  await page.goto(`${quietUrl}/events`);
  const main = page.locator('main');
  await expect(main.getByRole('heading', { level: 1 })).toContainText('Gerade nichts geplant');
  await expect(main).toContainText('Do 14. Jänner, 19:00 Uhr');
  await expect(main).toContainText('Schon vorbei');
  await page.getByRole('link', { name: /Nächster Open Day/ }).click();
  await expect(page).toHaveURL(/\/kalender\?tag=2027-01-07#t-2027-01-07$/);
});

test('the overview and the page of an event have their own banner', async ({ page }) => {
  const width = (image: HTMLImageElement) => image.naturalWidth;
  await page.goto('/events');
  const card = (name: RegExp) => page.locator('a.evf').filter({ hasText: name });
  await expect
    .poll(() =>
      card(/Stick-Workshop/)
        .locator('img')
        .evaluate(width),
    )
    .toBeGreaterThan(0);
  await expect(card(/Löt-Workshop/).locator('canvas')).toHaveAttribute('data-m', 'messgeraet');
  await page.goto(event(3));
  await expect(page.locator('.evhero canvas')).toHaveAttribute('data-m', 'sticken');
  await page.goto(event(5));
  await expect.poll(() => page.locator('.evhero img').evaluate(width)).toBeGreaterThan(0);
  // It fills the head of the page, with the text on it in the chosen colour.
  const box = (selector: string) => page.locator(selector).boundingBox();
  expect(await box('.evhero img')).toEqual(await box('.evhero'));
  await expect(page.locator('.evhero h1')).toHaveCSS('color', 'rgb(23, 17, 49)');
  await expect(page.locator('.evhero > div')).toHaveCSS('background-color', 'rgb(112, 217, 214)');
});

test('a visitor signs up with a code and cancels with the private link', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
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
  await expect(page.locator('#platz')).toContainText('Wir haben dir eine E-Mail mit allen Infos geschickt.');
  // The link is copied, not opened. Where copying is not possible, it is shown.
  await page.getByRole('button', { name: 'Link zum Absagen kopieren' }).click();
  await expect(page.getByRole('button', { name: 'Link kopiert' })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/^http:\/\/localhost:\d+\/events\/absagen#token=/);
  const copy = page.getByRole('button', { name: 'Link zum Absagen kopieren' });
  await expect(copy).toBeVisible();
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await copy.click();
  await expect(page.getByRole('link', { name: link })).toBeVisible();
  await page.goto(event(3));
  await expect(page.locator('main')).toContainText('2 Plätze frei');
  await page.goto(link);
  await page.getByRole('button', { name: 'Platz absagen' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Abgesagt');
  await page.goto(event(3));
  await expect(page.locator('main')).toContainText('3 Plätze frei');
});

test('with an account it takes no code, and cancelling is on the page', async ({ page }) => {
  await page.goto('/account/sign-in#token=example-token');
  await page.getByRole('button', { name: 'Lieber auf diesem Gerät anmelden' }).click();
  await page.goto(event(2));
  await page.getByRole('link', { name: 'Mithelfen: Vor dem Start, Empfang' }).click();
  await expect(page.locator('#platz')).toContainText('Angemeldet als Lena Beispiel.');
  await page.locator('#platz').getByRole('button', { name: 'Mithelfen' }).click();
  await expect(page.getByRole('heading', { name: 'Du bist dabei' })).toBeVisible();
  await page.goto('/konto');
  const own = page.locator('.evmein');
  await expect(own).toContainText('Vor dem Start, Empfang');
  await own.getByRole('link', { name: 'Repair-Café' }).click();
  await expect(page.locator('.evhilf')).toContainText('Du bist dabei');
  await own.getByRole('button', { name: 'Absagen' }).click();
  await expect(own).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Mithelfen: Vor dem Start, Empfang' })).toBeVisible();
});

test('the code signs in whoever has an account, and the place belongs to it', async ({ page }) => {
  const send = async (code: string) => {
    await page.getByLabel('Code aus der E-Mail').fill(code);
    await page.getByRole('button', { name: 'Mithelfen' }).click();
  };
  const account = page.locator('#konto');
  await page.goto(event(2));
  await page.getByRole('link', { name: 'Mithelfen: Vor dem Start, Empfang' }).click();
  await details(page, 'lena@example.org');
  await send('000000');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(account).toHaveText('Anmelden');
  await send(CODE);
  await expect(page.locator('#platz')).toContainText('Wir haben dich angemeldet und deinen Platz dort gespeichert.');
  await expect(page.getByRole('link', { name: 'Dein privater Link zum Absagen' })).toHaveCount(0);
  await expect(account).toHaveText('Konto');
  const own = page.locator('.evmein');
  await expect(own).toContainText('Vor dem Start, Empfang');

  // Signing up once more from another browser finds the same place.
  await page.context().clearCookies();
  await page.goto(event(2));
  await page.getByRole('link', { name: 'Mithelfen: Vor dem Start, Empfang' }).click();
  await details(page, 'lena@example.org');
  await send(CODE);
  await expect(page.getByRole('heading', { name: 'Du bist dabei' })).toBeVisible();
  await expect(own.getByRole('listitem')).toHaveCount(1);
  await own.getByRole('button', { name: 'Absagen' }).click();
  await expect(own).toHaveCount(0);
});

test('the English page stays English while signing up', async ({ page }) => {
  await page.goto(`/en${event(3)}`);
  await page.getByRole('link', { name: 'Save a place' }).click();
  await page.getByLabel('First name').fill('Lena');
  await page.getByLabel('Last name').fill('Beispiel');
  await page.getByLabel('Email').fill('lena@example.org');
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByRole('heading', { name: 'Enter the code' })).toBeVisible();
  await expect(page).toHaveURL(/\/en\/events\//);
});

test('links from the mails of Core open the page for cancelling', async ({ page }) => {
  await page.goto(`/events/signup/manage#token=${'x'.repeat(43)}`);
  await expect(page).toHaveURL(/\/events\/absagen\?hilfe/);
  await page.getByRole('button', { name: 'Platz absagen' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Link ungültig');
  // The language of the mail counts, not that of the browser.
  await page.goto(`/events/registration/manage?lang=en#token=${'x'.repeat(43)}`);
  await expect(page).toHaveURL(/\/en\/events\/cancel$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Can’t make it?');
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
  // Another visitor: the tests before used up most tries of one.
  test.use({ javaScriptEnabled: false, extraHTTPHeaders: { 'x-forwarded-for': '192.0.2.7' } });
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
