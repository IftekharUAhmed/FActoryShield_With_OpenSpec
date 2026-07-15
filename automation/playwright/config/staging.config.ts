// Staging environment config — PLACEHOLDER, not usable yet. Same rationale as dev.config.ts:
// no staging deployment exists as of this planning pass. Do not hardcode a URL speculatively.
import { defineConfig } from '@playwright/test';
import { baseConfig } from './base.config';

export default defineConfig({
  ...baseConfig,
  retries: 3,
  use: {
    ...baseConfig.use,
    baseURL: process.env.API_BASE_URL_STAGING, // intentionally undefined until staging exists
  },
});
