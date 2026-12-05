import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e',
  // The CI fixture uses one synthetic Supabase user; serialize browser sessions
  // to avoid concurrent auth refreshes and isolate browser test state.
  workers: process.env.CI ? 1 : undefined,
  use: { baseURL: 'http://127.0.0.1:3000', headless: true },
  webServer: {
    command: process.env.CI
      ? 'pnpm --filter @ai-platform/web start'
      : 'pnpm --filter @ai-platform/web dev',
    url: 'http://127.0.0.1:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
