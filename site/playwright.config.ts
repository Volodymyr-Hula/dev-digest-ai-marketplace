import { defineConfig, devices } from '@playwright/test';

// Tests the built site (`npm run build` first) under the same base path as on GitHub Pages.
const url = 'http://localhost:4319/dev-digest-ai-marketplace/';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: url },
  webServer: { command: 'npm run preview -- --port 4319 --strictPort', url, reuseExistingServer: !process.env.CI },
});
