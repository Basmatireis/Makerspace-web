import { devices, expect, test, type Page } from '@playwright/test';

const PRINT = '0193f5a0-0000-7000-8000-000000000805';
const JOB = '0193f5a0-0000-7000-8000-000000000405';

async function signIn(page: Page) {
  await page.goto('/account/sign-in#token=example-token');
  await expect(page).toHaveURL('/anmelden/link');
  await page.getByRole('button', { name: 'Lieber auf diesem Gerät anmelden' }).click();
}

test('asking for a link never tells whether there is an account', async ({ page }) => {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail').fill('someone@example.org');
  await page.getByRole('button', { name: 'Link schicken' }).click();
  await expect(page).toHaveURL('/anmelden?gesendet');
  await expect(page.getByText('Wenn es zu dieser Adresse ein Konto gibt')).toBeVisible();
});

test('a link from another device signs in only after a button, and the browser never sees the session of Core', async ({
  page,
  context,
}) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo Lena');
  const cookie = (await context.cookies()).find((item) => item.name === 'konto');
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax' });
  expect(cookie?.value).not.toContain('example-session');
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await page.goto('/konto');
  await expect(page).toHaveURL(/\/anmelden/);
});

async function askForLink(page: Page, email: string) {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail').fill(email);
  await page.getByRole('button', { name: 'Link schicken' }).click();
  await expect(page).toHaveURL('/anmelden?gesendet');
}

test('confirming on the phone signs in the computer that asked', async ({ page, browser }) => {
  await askForLink(page, 'phone@example.org');
  const phone = await (await browser.newContext({ ...devices['Pixel 7'], locale: 'de-AT' })).newPage();
  await phone.goto('/account/sign-in#token=link:phone@example.org');
  await expect(phone.locator('main')).toContainText('Chrome, ');
  await expect(phone.locator('main')).toContainText('localhost:4329');
  // Opening alone changes nothing.
  expect(
    (await page.request.post('/anmelden/warten', { headers: { origin: new URL(page.url()).origin } })).status(),
  ).toBe(204);
  await phone.getByRole('button', { name: 'Ja, dort anmelden' }).click();
  await expect(phone.getByRole('heading', { name: 'Bestätigt' })).toBeVisible();
  await expect(page).toHaveURL('/konto');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo Lena');
  await phone.goto('/konto');
  await expect(phone).toHaveURL(/\/anmelden/);
  await phone.context().close();
});

test('it also works when the page that waits was closed, and leads to where they wanted to go', async ({
  page,
  browser,
}) => {
  await page.goto('/konto/kosten');
  await askForLink(page, 'closed@example.org');
  await page.goto('/');
  const phone = await browser.newPage();
  await phone.goto('/account/sign-in#token=link:closed@example.org');
  await phone.getByRole('button', { name: 'Ja, dort anmelden' }).click();
  await expect(phone.getByRole('heading', { name: 'Bestätigt' })).toBeVisible();
  await page.goto('/anmelden');
  await expect(page).toHaveURL('/konto/kosten');
  await phone.close();
});

test('in the same browser the link signs in without a press', async ({ page, context }) => {
  await askForLink(page, 'same@example.org');
  const mail = await context.newPage();
  await mail.goto('/account/sign-in#token=link:same@example.org');
  await expect(mail).toHaveURL('/konto');
  await expect(page).toHaveURL('/konto');
});

test('a used link explains itself', async ({ page }) => {
  await page.goto('/anmelden/link#token=old');
  await expect(page.getByRole('heading', { name: 'Dieser Link geht nicht' })).toBeVisible();
});

test('a print from a mail opens after signing in, with timelapse and file', async ({ page }) => {
  await page.goto(`/account/prints/${PRINT}`);
  await expect(page).toHaveURL(/\/anmelden/);
  await signIn(page);
  await expect(page).toHaveURL(`/konto/drucke/${PRINT}`);
  await expect(page.locator('video')).toBeVisible();
  const part = await page.request.get(`/konto/drucke/${PRINT}/zeitraffer`, { headers: { range: 'bytes=0-99' } });
  expect(part.status()).toBe(206);
  expect(part.headers()).toMatchObject({ 'content-length': '100', 'cache-control': 'private, no-store' });
  const file = await page.request.get(`/konto/drucke/${PRINT}/datei`);
  expect(file.headers()['content-disposition']).toContain('lampenschirm.3mf');
});

test('jobs and costs', async ({ page }) => {
  await signIn(page);
  await expect(page).toHaveURL('/konto');
  await page.getByRole('link', { name: 'Jobs', exact: true }).click();
  await page.getByRole('link', { name: 'Sticken' }).click();
  await expect(page.locator('.kjobs a')).toHaveCount(1);
  await page.goto(`/konto/jobs/${JOB}`);
  await expect(page.getByText('PLA Weiß, 148 g')).toBeVisible();
  await page.goto('/konto/kosten');
  await expect(page.locator('.kkopf')).toContainText('4,40 €');
  expect((await page.goto(`/konto/jobs/${JOB.replace(/5$/, '9')}`))?.status()).toBe(404);
});

test('a switch for notifications is saved at once', async ({ page }) => {
  await signIn(page);
  await expect(page).toHaveURL('/konto');
  await page.goto('/konto/benachrichtigungen');
  const news = page.getByRole('switch', { name: /Events und Neuigkeiten/ });
  await expect(news).not.toBeChecked();
  await news.press('Space');
  await expect(page.getByRole('status')).toHaveText('Gespeichert');
  await page.reload();
  await expect(news).toBeChecked();
  await news.press('Space');
  await expect(page.getByRole('status')).toHaveText('Gespeichert');
});

test('messages that always come have no switch, and the texts follow the language', async ({ page }) => {
  await signIn(page);
  await expect(page).toHaveURL('/konto');
  await page.goto('/konto/benachrichtigungen');
  await expect(page.locator('.kmz', { hasText: 'Neue Laborordnung' })).toContainText('immer');
  await expect(page.getByRole('switch', { name: /Neue Laborordnung/ })).toHaveCount(0);
  await expect(page.getByText('Nur in der App')).toHaveCount(0);
  await page.goto('/en/account/notifications');
  await expect(page.getByRole('switch', { name: /News & events/ })).toBeVisible();
});

test('account files need a session, and forms from other websites are refused', async ({ request }) => {
  expect((await request.get(`/konto/drucke/${PRINT}/zeitraffer`)).status()).toBe(401);
  const foreign = await request.post('/anmelden', {
    headers: { origin: 'https://evil.example' },
    form: { email: 'a@example.org' },
  });
  expect(foreign.status()).toBe(403);
});
