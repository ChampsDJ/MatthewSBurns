import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const origin = 'https://matthewsburns.com';
export const read = (file) => readFileSync(root + file, 'utf8');

// Every folder with an index.html is a page, so new pages are tested without editing this list.
export const allPages = globSync('**/index.html', { cwd: root, exclude: (f) => /node_modules|playwright-report|test-results/.test(String(f.name ?? f)) })
  .map((f) => '/' + f.replaceAll('\\', '/').replace(/index\.html$/, ''))
  .sort();
export const publicPages = allPages.filter((p) => p !== '/thanks/');
export const fileFor = (page) => page.slice(1) + 'index.html';
