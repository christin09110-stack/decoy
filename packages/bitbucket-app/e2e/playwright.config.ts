import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './specs',
  outputDir: './results',
  reporter: [['list']],
  fullyParallel: true,
  workers: 2,
  use: { baseURL: 'http://127.0.0.1:5317', launchOptions: { args: ['--no-sandbox'] } },
  webServer: { command: 'npx vite --port 5317 --strictPort --host 127.0.0.1', cwd: '../ui', url: 'http://127.0.0.1:5317', reuseExistingServer: true, timeout: 60_000 },
});
