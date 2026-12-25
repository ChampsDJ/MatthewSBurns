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
