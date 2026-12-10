const { defineConfig, devices } = require('@playwright/test');

const port = Number(process.env.PORT) || 3000;
const baseURL = `http://localhost:${port}`;

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: false, // Dijalankan berurutan agar data uji CRUD & transaksi tidak bentrok
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: 'html',
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm start',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60 * 1000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});