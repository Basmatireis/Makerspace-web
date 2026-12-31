import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4329';
/** The same website while no event is planned */
export const quietUrl = 'http://localhost:4330';

const server = (address: string, corePort: string, env = {}) => ({
  command: 'node scripts/with-example-core.mjs node dist/server/entry.mjs',
  url: `${address}/health`,
  env: {
    HOST: '127.0.0.1',
    PORT: new URL(address).port,
    WEBSITE_URL: address,
    EXAMPLE_CORE_PORT: corePort,
    TRUSTED_PROXIES: '1',
    ...env,
  },
  reuseExistingServer: false,
});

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
  webServer: [server(url, '4429'), server(quietUrl, '4430', { EXAMPLE_NO_EVENTS: '1' })],
});
