import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { workspaceRoot } from '@nx/devkit';

const apiURL = 'http://127.0.0.1:53000';
const baseURL = 'http://127.0.0.1:58000';

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  ...nxE2EPreset(__filename, { testDir: './src' }),
  use: {
    baseURL,
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },
  // Dedicated ports and no reuse, so tests never run against a development server.
  webServer: [
    {
      name: 'api',
      command: 'node apps/api/test-support.js',
      url: apiURL,
      reuseExistingServer: false,
      cwd: workspaceRoot,
    },
    {
      name: 'web',
      command: 'yarn next dev --hostname 127.0.0.1 --port 58000',
      url: baseURL,
      reuseExistingServer: false,
      cwd: `${workspaceRoot}/apps/web`,
      env: { NEXT_PUBLIC_API_BASE_URL: apiURL },
      timeout: 120_000,
    },
  ],
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
