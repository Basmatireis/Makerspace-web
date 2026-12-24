import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4329';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // One example Core holds the notification settings.
  workers: 2,
  use: { baseURL: url, trace: 'retain-on-failure', locale: 'de-AT' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] }, testMatch: 'layout.spec.ts' },
  ],
  webServer: {
    command: 'node scripts/with-example-core.mjs node dist/server/entry.mjs',
    url: `${url}/health`,
    env: { HOST: '127.0.0.1', PORT: '4329', WEBSITE_URL: url, EXAMPLE_CORE_PORT: '4429' },
    reuseExistingServer: false,
  },
});
