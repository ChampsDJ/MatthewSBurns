import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { allPages } from './site.js';

for (const path of [...allPages, '/404.html']) {
  test(`${path} loads cleanly and fits the screen`, async ({ page }) => {
    const problems = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
    page.on('requestfailed', (r) => problems.push(`failed ${r.url()}`));

    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);

    const broken = await page.evaluate(async () => {
      const images = [...document.images];
      images.forEach((i) => (i.loading = 'eager'));
      await Promise.all(images.map((i) => i.decode().catch(() => {})));
      return images.filter((i) => !i.naturalWidth).map((i) => i.src);
    });
    expect(broken, 'broken images').toEqual([]);

    const start = page.viewportSize();
    for (const width of start.width < 600 ? [320, 360, start.width] : [768, 1001, start.width, 1920]) {
      await page.setViewportSize({ width, height: start.height });
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(extra, `sideways scroll at ${width}px`).toBeLessThanOrEqual(0);
    }
    expect(problems).toEqual([]);
  });

  test(`${path} is accessible`, async ({ page }) => {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  });
}
