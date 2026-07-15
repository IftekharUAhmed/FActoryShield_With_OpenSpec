// Shared base config. Environment-specific files (local/dev/staging.config.ts) spread this and
// override only what differs (baseURL, retries, etc.) — pattern per `playwright-config.md`.
import { defineConfig } from '@playwright/test';
import path from 'path';

export const baseConfig = defineConfig({
  testDir: path.resolve(__dirname, '../../tests'),
  outputDir: path.resolve(__dirname, '../../test-results'),
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { outputFolder: path.resolve(__dirname, '../../playwright-report'), open: 'never' }],
    ['junit', { outputFile: path.resolve(__dirname, '../../test-results/results.xml') }],
    ['list'],
  ],
  use: {
    // Standardized timeouts per playwright-config.md — do not override inline except for
    // documented slow-path exceptions using a dedicated fixture, not ad hoc literals.
    actionTimeout: 15000,
    navigationTimeout: 30000,
    trace: 'retain-on-failure-and-retries',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    // No baseURL here — set per-environment in local/dev/staging.config.ts. An API-only run
    // (Phase 2) uses this via the `request` fixture; a browser run (Phase 3) uses `page.goto`
    // relative to the same baseURL once one is configured against a real frontend origin.
  },
  timeout: 60000,
  expect: { timeout: 10000 },
});
