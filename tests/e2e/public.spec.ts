import { expect, test } from '@playwright/test';

test('the start page shows what is on, in both languages', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Wieder ab Do 7.1., 16:00')).toBeVisible();
  await expect(page.locator('.hinweis')).toHaveCount(1);
  await expect(page.getByRole('link', { name: /Wir machen Pause bis 6. Jänner/ })).toHaveAttribute(
    'href',
    '/kalender?tag=2027-01-07#t-2027-01-07',
  );
  await expect(page.locator('.live > div')).toHaveCount(4);
  expect((await (await page.request.get('/teile/live')).text()).match(/<h3>/g)).toHaveLength(4);
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL('/en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Just start');
});

test('the banner is at the top of every page', async ({ page }) => {
  for (const path of [
    '/kalender',
    '/geraete',
    '/material',
    '/events',
    '/aktuelles',
    '/mitmachen',
    '/anmelden',
    '/nichts',
  ]) {
    await page.goto(path);
    await expect(page.locator('.hinweis'), path).toContainText('Wir machen Pause bis 6. Jänner');
  }
  await page.goto('/en/equipment');
  await expect(page.locator('.hinweis')).toHaveAttribute('href', /^\/en\/calendar/);
  // The banner and the room fit the window together.
  const room = () =>
    page.locator('.wr').evaluate((box) => Math.round(box.getBoundingClientRect().bottom - innerHeight));
  await expect.poll(room).toBeCloseTo(0);
});

test('tells Core its devices and material groups at the start', async ({ request }) => {
  const answer = await request.get('http://127.0.0.1:4429/api/v1/website/places', {
    headers: { 'x-website-key': 'example-key' },
  });
  const { devices, materialGroups } = await answer.json();
  expect(devices).toContainEqual({ slug: 'drehbank', name: { de: 'Drehbank', en: 'Lathe' } });
  expect(materialGroups).toContainEqual({ slug: 'folie', name: { de: 'Folien', en: 'Vinyl' } });
});

test('the calendar answers when help for an area is there', async ({ page }) => {
  await page.goto('/kalender');
  await page.evaluate(() => ((window as { stays?: boolean }).stays = true));
  await page.getByRole('group', { name: 'Was hast du vor?' }).getByRole('link', { name: 'Sticken' }).click();
  await expect(page).toHaveURL('/kalender?was=sticken');
  await expect(page.locator('.kantw')).toContainText('Di 12. Jänner');
  await page.getByRole('link', { name: /^7. Jänner, Open Day/ }).click();
  await expect(page.locator('.kwo')).toContainText('Lasern');
  // The page changed without being loaded again, and going back works.
  expect(await page.evaluate(() => (window as { stays?: boolean }).stays)).toBe(true);
  await page.goBack();
  await expect(page.locator('.kwo')).toHaveCount(0);
});

test('a device opens the calendar with what it is for', async ({ page }) => {
  await page.goto('/geraete/brother-pr1055x');
  await page.getByRole('link', { name: 'Passender Open Day: Di 12.1.' }).click();
  await expect(page).toHaveURL('/kalender?was=sticken');
  await expect(page.locator('.kantw')).toContainText('Di 12. Jänner');
});

test('the calendar lists areas nobody is planned for', async ({ page }) => {
  await page.goto('/kalender');
  await page.getByRole('group', { name: 'Was hast du vor?' }).getByRole('link', { name: 'Siebdruck' }).click();
  await expect(page.locator('.kantw')).toContainText('Derzeit nicht');
  await expect(page.getByText('Erste Hilfe')).toHaveCount(0);
});

test('devices can be filtered, opened and paged through', async ({ page }) => {
  await page.goto('/geraete');
  await page.getByRole('link', { name: 'Textil', exact: true }).click();
  await expect(page.locator('.wgruppe li')).toHaveCount(2);
  await page.getByRole('link', { name: /Brother PR1055X/ }).click();
  await expect(page).toHaveURL('/geraete/brother-pr1055x');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.getByRole('tab', { name: 'So läuft es ab' }).click();
  await expect(page.getByRole('tabpanel')).toContainText('Wir spannen den Stoff ein');
  await page
    .getByRole('navigation', { name: 'Weitere Geräte' })
    .getByRole('link', { name: /Siebdruck/ })
    .click();
  await expect(page.getByRole('tab', { name: 'So läuft es ab' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('link', { name: 'Termin anfragen' })).toHaveAttribute('href', /^mailto:/);
});

test('material is found while typing', async ({ page }) => {
  await page.goto('/material');
  const search = page.getByRole('searchbox');
  await search.pressSequentially('garn blau');
  await expect(page).toHaveURL('/material?q=garn+blau');
  await expect(page.locator('.matliste li')).toHaveText(['Hellblau', 'Blau', 'Marineblau']);
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('garn blau');
});

test('many colours share one row and show their name when chosen', async ({ page }) => {
  await page.goto('/material?art=filament');
  const fan = page.getByRole('radiogroup').first();
  const colors = fan.getByRole('radio');
  const chosen = page.getByRole('radio', { checked: true });
  await expect(chosen).toHaveCount(0);
  await fan.scrollIntoViewIfNeeded();
  const box = (await fan.locator('.mark').last().boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 20);
  await expect(colors.last()).toBeChecked();
  await expect(fan.locator('label > span').last()).toBeVisible();
  await expect(fan.locator('label > span').first()).toBeHidden();
  // Nothing is chosen without a pointer, and the keyboard opens the row too.
  await page.mouse.move(0, 0);
  await expect(chosen).toHaveCount(0);
  await colors.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(colors.nth(1)).toBeChecked();
  await page.getByRole('link', { name: 'Filter löschen' }).click();
  await expect(page).toHaveURL('/material');
  await expect(chosen).toHaveCount(0);
});

test('a row of colours opens while the pointer keeps moving', async ({ page }) => {
  await page.goto('/material?art=filament');
  const row = page.locator('.faecher').first();
  await row.scrollIntoViewIfNeeded();
  const box = (await row.boundingBox())!;
  for (let step = 0; step < 40; step++) await page.mouse.move(box.x + 40 + step * 3, box.y + 20);
  // Right after the last move, without a pause in which it could catch up.
  const open = await row.evaluate((element) => {
    const name = element.querySelector(':checked + label > span');
    return name ? Number(getComputedStyle(name).opacity) : 0;
  });
  expect(open).toBeGreaterThan(0.8);
});

test('thread hangs on a wall and tells its name', async ({ page }) => {
  await page.goto('/material?art=stickgarn');
  const names = page.locator('.wand label > span:visible');
  await expect(names).toHaveCount(0);
  await page.locator('.wand label').nth(1).hover();
  await expect(names).toHaveCount(1);
  // A click does not keep it once the pointer is gone, and the keyboard finds it too.
  await page.locator('.wand label').nth(1).click();
  await page.mouse.move(0, 0);
  await expect(names).toHaveCount(0);
  await page.locator('.wand input').first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(names).toHaveCount(1);
});

test('a wave runs through a row, but not under the pointer', async ({ page }) => {
  await page.goto('/material?art=stickgarn');
  const fan = page.getByRole('radiogroup').first();
  const moving = fan.locator('li[style*="--welle"]');
  await fan.scrollIntoViewIfNeeded();
  await expect(moving.first()).toBeAttached({ timeout: 20_000 });
  await fan.locator('label').first().hover();
  await expect(moving).toHaveCount(0);
});

test('what runs low is marked', async ({ page }) => {
  await page.goto('/material?art=stickgarn');
  const group = page.locator('.matliste > div');
  await expect(group.locator('.hinfahren').getByText('Nur noch wenig da')).toBeVisible();
  await expect(group.getByText('Wenig da', { exact: true })).toHaveCount(1);
  await page.goto('/material?art=stickgarn&farbe=gruen');
  await expect(page.locator('.benannt li', { hasText: 'Mint' })).toContainText('Wenig da');
  await expect(page.locator('.benannt li', { hasText: 'Oliv' })).not.toContainText('Wenig da');
});

test('filters go together, and a colour finds all its shades', async ({ page }) => {
  await page.goto('/material');
  const filters = page.getByRole('group', { name: 'Material filtern' });
  await filters.locator('summary', { hasText: 'Farbe' }).click();
  await filters.getByRole('link', { name: /^Grün/ }).click();
  await expect(page).toHaveURL('/material?farbe=gruen');
  await expect(filters.locator('[open]')).toHaveCount(0);
  await filters.locator('summary', { hasText: 'Material' }).click();
  await filters.getByRole('link', { name: /^Stickgarn/ }).click();
  await expect(page).toHaveURL('/material?art=stickgarn&farbe=gruen');
  for (const name of ['Grün', 'Dunkelgrün', 'Mint', 'Oliv'])
    await expect(page.locator('.matliste li').getByText(name, { exact: true })).toBeAttached();
  await expect(page.locator('.matliste li').getByText('Rot', { exact: true })).toHaveCount(0);
  await filters.getByRole('link', { name: 'Filter löschen' }).click();
  await filters.locator('summary', { hasText: 'Material' }).click();
  await filters.getByRole('link', { name: /^PLA/ }).click();
  await expect(page).toHaveURL('/material?art=filament&sorte=PLA');
  await expect(page.locator('.matliste h3')).toHaveCount(1);
});

test('every group with colours says how to see their names', async ({ page }) => {
  await page.goto('/material');
  for (const name of ['Filament', 'Stickgarn', 'Folien']) {
    const group = page.locator('.matliste > div', { has: page.getByRole('heading', { name, exact: true }) });
    await expect(group.getByText('Fahr über die Farben, um ihre Namen zu sehen')).toBeVisible();
    await expect(group.getByRole('radio').first()).toBeAttached();
  }
});

test('posts show their text and pictures from this website only', async ({ page }) => {
  const elsewhere: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith('http://localhost:4329/')) elsewhere.push(request.url());
  });
  await page.goto('/aktuelles');
  await page.getByRole('link', { name: /UV-Drucker/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/UV-Drucker/);
  await expect(page.locator('.banner img')).toHaveJSProperty('complete', true);
  expect(elsewhere).toEqual([]);
});

test('the next meeting stands on the page for joining', async ({ page }) => {
  await page.goto('/mitmachen');
  await expect(page.locator('.msitz')).toContainText('Do 14. Jänner');
});

test('unknown pages answer 404 in the right language', async ({ page }) => {
  expect((await page.goto('/en/news/nope'))?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
});

test('the dimmed view is kept', async ({ page }) => {
  await page.goto('/');
  await page.locator('#ansicht').click();
  const dimmed = await page.locator('html').evaluate((html) => html.classList.contains('dunkel'));
  await page.reload();
  expect(await page.locator('html').evaluate((html) => html.classList.contains('dunkel'))).toBe(dimmed);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('calendar, search and devices still work', async ({ page }) => {
    await page.goto('/kalender');
    await page.getByRole('link', { name: 'Sticken', exact: true }).click();
    await expect(page.locator('.kantw')).toContainText('Di 12. Jänner');
    await page.goto('/geraete/muse-a3');
    await expect(page.locator('.wblatt')).toHaveCount(2);
    for (const panel of await page.locator('.wblatt').all()) await expect(panel).toBeVisible();
    await page.goto('/material?q=rot');
    await expect(page.locator('.matliste')).toContainText('Rot');
  });
});

test('a post without a picture shows the machines in its colour', async ({ page }) => {
  await page.goto('/aktuelles');
  await expect(page.locator('.cover .muster')).toHaveCount(1);
  const pattern = page.waitForResponse(/\/muster\/[a-z0-9]+-534ea6\.svg$/);
  await page.goto('/aktuelles/sitzung');
  expect((await pattern).headers()['content-type']).toBe('image/svg+xml');
  await expect(page.locator('.banner .muster')).toBeVisible();
  // A picture for the overview alone does not keep the pattern off the page of the post.
  await page.goto('/aktuelles/last-minute');
  await expect(page.locator('.banner .muster')).toBeVisible();
  expect((await page.request.get('/muster/nichts-534ea6.svg')).status()).toBe(404);
});

test('the drawing of an area turns with the mouse and goes back', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Das kannst du hier machen' })).toBeVisible();
  const card = page.locator('.kategorien a').first();
  await card.scrollIntoViewIfNeeded();
  const drawing = () => card.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect.poll(() => card.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.width)).not.toBe(300);
  const still = await drawing();
  await card.hover({ position: { x: 10, y: 40 } });
  await expect.poll(drawing).not.toBe(still);
  await page.mouse.move(0, 0);
  await expect.poll(drawing).toBe(still);
});

test('a shared link shows a picture and the date of the event', async ({ page }) => {
  const meta = (name: string) => page.locator(`meta[property="og:${name}"]`).getAttribute('content');
  await page.goto('/events');
  await page.goto((await page.locator('a.evf', { hasText: 'Repair-Café' }).first().getAttribute('href'))!);
  expect(await meta('title')).toBe('Repair-Café');
  expect(await meta('description')).toMatch(/^Mi 13\. Jänner, 17–20 Uhr/);
  const picture = await page.request.get((await meta('image'))!);
  expect(picture.headers()['content-type']).toBe('image/jpeg');
  expect((await picture.body()).length).toBeLessThan(600_000);
  // The account has no picture of its own and tells nothing in it.
  await page.goto('/anmelden');
  expect(await meta('image')).toContain('/vorschau/de/start.jpg');
  expect((await page.request.get('/vorschau/de/events/nichts.jpg')).status()).toBe(404);
});
