import { test, expect } from '@playwright/test';
import { allPages, fileFor, read } from './site.js';

const endpoint = 'https://api.web3forms.com/submit';

// Every request to the form service is caught here, so tests never send a real message.
test.beforeEach(async ({ page }) => {
  await page.route('https://api.web3forms.com/**', (route) => route.fulfill({ json: { success: true } }));
  await page.goto('/');
});

const fillRequired = async (page) => {
  await page.getByLabel('Your Name').fill('Test Person');
  await page.getByLabel('Email').fill('test@example.com');
  await page.getByLabel('Business Name').fill('Test Plumbing');
  await page.getByLabel('What Should the Website Do for You?').fill('Book more jobs');
};

test('sends everything the visitor typed', async ({ page }) => {
  await fillRequired(page);
  await page.getByLabel('Phone').fill('412-555-0100');
  await page.getByLabel('Budget').selectOption('$2,000–$2,800');
  const sent = page.waitForRequest(endpoint);
  await page.getByRole('button', { name: 'Send My Request' }).click();
  const request = await sent;
  expect(request.method()).toBe('POST');
  const data = Object.fromEntries(await new Response(request.postDataBuffer(), { headers: request.headers() }).formData());
  expect(data).toMatchObject({
    name: 'Test Person', email: 'test@example.com', phone: '412-555-0100', business: 'Test Plumbing',
    budget: '$2,000–$2,800', message: 'Book more jobs',
  });
  expect(data.access_key).toMatch(/^[0-9a-f-]{36}$/);
  expect(data).not.toHaveProperty('botcheck');
  await expect(page).toHaveURL('/thanks/');
});

test('says so when the request does not send', async ({ page }) => {
  await page.route(endpoint, (route) => route.fulfill({ status: 400, json: { success: false } }));
  await fillRequired(page);
  await page.getByRole('button', { name: 'Send My Request' }).click();
  await expect(page.getByRole('alert')).toContainText("didn't send");
  await expect(page.getByRole('button', { name: 'Send My Request' })).toBeEnabled();
  await expect(page).toHaveURL('/');
});

test('keeps the access key and form address out of the page source', () => {
  for (const file of [...allPages.map(fileFor), '404.html', 'form.js']) {
    expect(read(file), file).not.toMatch(/api\.web3forms\.com|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/);
  }
});

test('does not send with missing or invalid details', async ({ page }) => {
  let sent = 0;
  page.on('request', (r) => r.url().startsWith(endpoint) && sent++);
  const send = page.getByRole('button', { name: 'Send My Request' });
  await send.click();
  await page.getByLabel('Your Name').fill('Test Person');
  await page.getByLabel('Business Name').fill('Test Plumbing');
  await page.getByLabel('What Should the Website Do for You?').fill('Hello');
  await page.getByLabel('Email').fill('not-an-email');
  await send.click();
  expect(await page.getByLabel('Email').evaluate((e) => e.validity.valid)).toBe(false);
  await expect(page).toHaveURL('/');
  expect(sent).toBe(0);
});
