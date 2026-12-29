import { defineConfig, devices } from '@playwright/test';

// On your computer the tests use the Chrome you already have. GitHub installs its own browser.
const channel = process.env.CI ? undefined : 'chrome';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'on-first-retry', actionTimeout: 10_000 },
  webServer: { command: 'node tests/server.js 4173', url: 'http://127.0.0.1:4173', reuseExistingServer: false },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel }, testMatch: /(pages|navigation|form|clicks)\.spec\.js/ },
  ],
});
