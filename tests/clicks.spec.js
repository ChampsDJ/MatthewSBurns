import { test, expect } from '@playwright/test';
import { allPages } from './site.js';

// Clicks every visible link and question on every page, the way a visitor would.
for (const path of [...allPages, '/404.html']) {
  test(`${path} every link and question works when clicked`, async ({ page, context, baseURL }) => {
    test.setTimeout(60_000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // Other sites are replaced with a blank page, so this only tests where the click goes.
    await context.route((url) => !url.href.startsWith(baseURL), (route) => route.fulfill({ contentType: 'text/html', body: 'other site' }));
    await page.goto(path);

    for (const summary of await page.locator('main summary').all()) {
      const open = () => summary.evaluate((e) => e.parentElement.open);
      const before = await open();
      await summary.click();
      expect(await open()).toBe(!before);
    }

    // The header and footer are the same on every page (seo.spec.js checks that), so they are only clicked on the home page.
    const all = page.locator('a');
    const links = await all.evaluateAll((list, home) => list.map((a, i) => ({
      i, href: a.href, target: a.target, place: a.closest('header, main, footer')?.tagName, visible: a.checkVisibility(), answer: !!a.closest('main details'),
    })).filter((a) => a.visible && a.place && (home || a.place === 'MAIN')), path === '/');
    expect(links.length).toBeGreaterThan(0);
    await page.goto(path);
    const seen = new Set();
    for (const { i, href, target, place, answer } of links) {
      const link = all.nth(i);
      const key = `${place} ${href}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (answer) await page.locator('main details').filter({ has: page.locator(`a[href="${await link.getAttribute('href')}"]`) }).first().locator('summary').click();
      if (href.startsWith('tel:')) { expect(href).toBe('tel:+14122193134'); continue; }
      if (href.startsWith('mailto:')) { expect(href).toBe('mailto:webdev@champsentertainment.com'); continue; }
      if (target === '_blank') {
        const [popup] = await Promise.all([context.waitForEvent('page'), link.click()]);
        await popup.waitForURL(href);
        expect(await popup.evaluate(() => window.opener), `${href} can control this page`).toBeNull();
        await popup.close();
        continue;
      }
      await link.click();
      await expect(page).toHaveURL(href);
      if (href.startsWith(baseURL)) {
        await expect(page.locator('h1')).not.toHaveText("That Page Doesn't Exist");
        const { hash } = new URL(href);
        if (hash) await expect(page.locator(hash)).toBeInViewport();
      }
      await page.goto(path);
    }
    expect(errors).toEqual([]);
  });
}

test('keyboard users can skip to the content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('a.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/#main');
});
