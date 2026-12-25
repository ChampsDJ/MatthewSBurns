import { test, expect } from '@playwright/test';

const endpoint = 'https://api.web3forms.com/submit';

// Every request to the form service is caught here, so tests never send a real message.
test.beforeEach(async ({ page }) => {
  await page.route('https://api.web3forms.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'caught by test' }));
  await page.goto('/');
});

test('sends everything the visitor typed', async ({ page }) => {
  await page.getByLabel('Your Name').fill('Test Person');
  await page.getByLabel('Email').fill('test@example.com');
  await page.getByLabel('Phone').fill('412-555-0100');
  await page.getByLabel('Business Name').fill('Test Plumbing');
  await page.getByLabel('Budget').selectOption('$2,000–$2,800');
  await page.getByLabel('What Should the Website Do for You?').fill('Book more jobs');
  const sent = page.waitForRequest(endpoint);
  await page.getByRole('button', { name: 'Send My Request' }).click();
  const request = await sent;
  expect(request.method()).toBe('POST');
  const data = Object.fromEntries(new URLSearchParams(request.postData()));
  expect(data).toMatchObject({
    name: 'Test Person', email: 'test@example.com', phone: '412-555-0100', business: 'Test Plumbing',
    budget: '$2,000–$2,800', message: 'Book more jobs', redirect: 'https://matthewsburns.com/thanks/',
  });
  expect(data.access_key).toMatch(/^[0-9a-f-]{36}$/);
  expect(data).not.toHaveProperty('botcheck');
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
