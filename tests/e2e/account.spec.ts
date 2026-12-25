import { expect, test, type Page } from '@playwright/test';

const PRINT = '0193f5a0-0000-7000-8000-000000000805';
const JOB = '0193f5a0-0000-7000-8000-000000000405';

async function signIn(page: Page) {
  await page.goto('/account/sign-in#token=example-token');
  await expect(page).toHaveURL('/anmelden/link');
  await page.getByRole('button', { name: 'Jetzt anmelden' }).click();
}

test('asking for a link never tells whether there is an account', async ({ page }) => {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail').fill('someone@example.org');
  await page.getByRole('button', { name: 'Link schicken' }).click();
  await expect(page).toHaveURL('/anmelden?gesendet');
  await expect(page.getByText('Wenn es zu dieser Adresse ein Konto gibt')).toBeVisible();
});

test('a link signs in only after the button, and the browser never sees the session of Core', async ({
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

test('a used link explains itself', async ({ page }) => {
  await page.goto('/anmelden/link#token=old');
  await page.getByRole('button', { name: 'Jetzt anmelden' }).click();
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
