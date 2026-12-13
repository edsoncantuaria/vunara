import { defineConfig } from '@playwright/test';

const port = process.env.PORT ?? '8791';

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  use: { baseURL: process.env.BASE_URL ?? `http://127.0.0.1:${port}` },
  webServer: process.env.BASE_URL ? undefined : {
    command: 'bash scripts/serve-demo.sh',
    url: `http://127.0.0.1:${port}/up`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
