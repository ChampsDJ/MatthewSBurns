import { existsSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { allPages, fileFor, origin, publicPages, read, root } from './site.js';

const one = (html, pattern) => html.match(pattern)?.[1];
const decode = (s) => s?.replaceAll('&amp;', '&').replaceAll('&#x27;', "'");
const title = (html) => decode(one(html, /<title>(.*?)<\/title>/));
const description = (html) => decode(one(html, /name="description" content="(.*?)"/));

for (const page of publicPages) {
  test(`${page} has complete search tags`, () => {
    const html = read(fileFor(page));
    expect(title(html).length).toBeGreaterThan(20);
    expect(title(html).length).toBeLessThanOrEqual(62);
    expect(description(html).length).toBeGreaterThan(70);
    expect(description(html).length).toBeLessThanOrEqual(160);
    expect(one(html, /rel="canonical" href="(.*?)"/)).toBe(origin + page);
    expect(one(html, /property="og:url" content="(.*?)"/)).toBe(origin + page);
    expect(html).not.toContain('noindex');
    for (const [, json] of html.matchAll(/ld\+json">([\s\S]*?)<\/script>/g)) expect(JSON.parse(json)['@context']).toBe('https://schema.org');
  });
}

test('titles and descriptions are unique', () => {
  for (const get of [title, description]) {
    const all = publicPages.map((p) => get(read(fileFor(p))));
    expect(new Set(all).size).toBe(all.length);
  }
});

test('sitemap lists exactly the public pages', () => {
  const listed = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(origin, ''));
  expect(listed.sort()).toEqual(publicPages);
  expect(read('robots.txt')).toContain(`${origin}/sitemap.xml`);
  for (const f of ['404.html', 'thanks/index.html']) expect(read(f)).toContain('content="noindex"');
});

test('internal links, anchors and files exist', () => {
  for (const page of [...allPages.map(fileFor), '404.html']) {
    for (const [, url] of read(page).matchAll(/(?:href|src)="([/#][^"]*)"/g)) {
      const [path, hash] = url.split('#');
      const file = path ? path.slice(1) + (path.endsWith('/') ? 'index.html' : '') : page;
      expect(existsSync(root + file), `${page} links to ${url}`).toBe(true);
      if (hash) expect(read(file), `${page} links to ${url}`).toContain(`id="${hash}"`);
    }
  }
});

test('header and footer match on every page', () => {
  const part = (f, tag) => read(f).match(new RegExp(`<${tag} class="(?:top|foot)">[\\s\\S]*?</${tag}>`))[0].replaceAll(' aria-current="page"', '');
  for (const tag of ['header', 'footer']) {
    for (const page of [...allPages.map(fileFor), '404.html']) expect(part(page, tag), page).toBe(part('index.html', tag));
  }
});

test('prices agree across the site', () => {
  for (const price of ['$900–$1,300', '$2,000–$2,800', '$3,800–$5,500']) {
    for (const file of ['index.html', 'pricing/index.html']) expect(read(file), file).toContain(price);
  }
  for (const price of ['$35/mo', '$45/mo', '$60/mo']) expect(read('website-care-hosting/index.html')).toContain(price);
});

test('headings start with a capital and use title case', () => {
  const small = new Set('a an and as at but by for from in into of on or the to with'.split(' '));
  for (const page of [...allPages.map(fileFor), '404.html']) {
    for (const [, , inner] of read(page).matchAll(/<(h[1-3]|summary)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
      const words = inner.replace(/<[^>]+>/g, ' ').trim().split(/\s+/);
      words.forEach((w, i) => {
        if (/^[a-z]/.test(w) && (i === 0 || !small.has(w))) throw new Error(`${page}: "${words.join(' ')}" needs a capital on "${w}"`);
      });
    }
  }
});

test('links to other sites work', async ({ request }) => {
  const urls = new Set(allPages.flatMap((p) => [...read(fileFor(p)).matchAll(/<a [^>]*href="(https:[^"]+)"/g)].map((m) => m[1])));
  for (const url of urls) {
    // A slow or blocking site is not a broken link, so only "not found" answers fail.
    const status = await request.get(url, { timeout: 15000 }).then((r) => r.status(), () => 0);
    expect([404, 410], `${url} answered ${status}`).not.toContain(status);
  }
});
