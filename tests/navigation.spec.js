import { test, expect } from '@playwright/test';

test('main navigation reaches each page and marks it', async ({ page, isMobile }) => {
  for (const [name, path] of [['Work', '/work/'], ['Pricing', '/pricing/'], ['Hosting', '/website-care-hosting/'], ['About', '/about/']]) {
    await page.goto('/');
    if (isMobile) await page.getByText('Menu', { exact: true }).click();
    const nav = page.getByRole('navigation', { name: isMobile ? 'Mobile' : 'Main' });
    await nav.getByRole('link', { name }).click();
    await expect(page).toHaveURL(path);
    if (isMobile) await page.getByText('Menu', { exact: true }).click();
    await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
  }
});

test('logo goes home and the quote button reaches the form', async ({ page, isMobile }) => {
  await page.goto('/pricing/');
  await page.locator('header .logo').click();
  await expect(page).toHaveURL('/');
  await page.goto('/pricing/');
  if (isMobile) await page.getByText('Menu', { exact: true }).click();
  await page.locator('header').getByRole('link', { name: 'Get a Quote' }).click();
  await expect(page).toHaveURL('/#contact');
  await expect(page.getByLabel('Your Name')).toBeInViewport();
});

test('unknown addresses show the styled 404 page', async ({ page }) => {
  for (const path of ['/nope', '/some/deep/page']) {
    const response = await page.goto(path);
    expect(response.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText("That Page Doesn't Exist");
    await expect(page.locator('header.top')).toHaveCSS('background-color', 'rgb(20, 19, 15)');
  }
});

test('FAQ answers open', async ({ page }) => {
  await page.goto('/#faq');
  await page.getByText('Do I Own the Website?').click();
  await expect(page.getByText('your domain is registered in your name')).toBeVisible();
});

test('phone menu closes after tapping Get a Quote, tapping outside, pressing Escape or tabbing away', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the menu only shows on small screens');
  await page.goto('/');
  const menu = page.locator('details.menu');
  const open = async () => {
    await menu.locator('summary').tap();
    await expect(menu).toHaveAttribute('open', '');
  };

  await open();
  await menu.getByRole('link', { name: 'Get a Quote' }).tap();
  await expect(menu).not.toHaveAttribute('open');
  await expect(page).toHaveURL('/#contact');
  await expect(page.getByLabel('Your Name')).toBeInViewport();

  await open();
  await page.touchscreen.tap(200, 780);
  await expect(menu).not.toHaveAttribute('open');

  await open();
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open');

  await open();
  await menu.getByRole('link', { name: 'Get a Quote' }).focus();
  await page.keyboard.press('Tab');
  await expect(menu).not.toHaveAttribute('open');
});

test('the whole menu can be reached on a phone held sideways', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the menu only shows on small screens');
  await page.setViewportSize({ width: 740, height: 360 });
  await page.goto('/pricing/');
  await page.locator('.menu summary').tap();
  const nav = page.getByRole('navigation', { name: 'Mobile' });
  expect(await nav.evaluate((e) => e.getBoundingClientRect().bottom)).toBeLessThanOrEqual(360);
  await nav.getByRole('link', { name: 'Get a Quote' }).tap();
  await expect(page).toHaveURL('/#contact');
});
