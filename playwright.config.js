import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const installed = '/opt/pw-browsers/chromium';
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { actionTimeout: 5000, launchOptions: existsSync(installed) ? { executablePath: installed } : {}, timezoneId: 'America/New_York', trace: 'retain-on-failure' },
  webServer: { command: 'node scripts/serve.mjs', env: { ACCOUNTS: 'on' }, url: 'http://localhost:4173/', reuseExistingServer: !process.env.CI },
});
