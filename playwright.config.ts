import { defineConfig } from '@playwright/test';

// Firefox only (project requirement). FF_PATH lets a machine point at a specific Firefox build,
// e.g. when the bundled one cannot start; CI uses Playwright's own download.
const launchOptions = process.env.FF_PATH ? { executablePath: process.env.FF_PATH } : {};

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: 4,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]],
  use: { baseURL: (process.env.BASE_URL || 'http://localhost:4321').replace(/\/?$/, '/'), trace: 'retain-on-failure', browserName: 'firefox', launchOptions },
  webServer: process.env.BASE_URL ? undefined : { command: 'npx astro preview --port 4321', url: 'http://localhost:4321/ar/', reuseExistingServer: true, timeout: 60_000 },
  projects: [
    { name: 'firefox-desktop', use: { browserName: 'firefox', viewport: { width: 1440, height: 900 } } },
    { name: 'firefox-mobile', use: { browserName: 'firefox', viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
});
