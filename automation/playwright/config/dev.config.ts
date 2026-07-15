// Dev environment config — PLACEHOLDER, not usable yet.
//
// No shared dev deployment exists as of this planning pass (see automation-summary.md, Phase 2
// trigger conditions). Deliberately left with no baseURL default: if TEST_ENV=dev runs without
// API_BASE_URL_DEV set, Playwright will fail fast on an empty baseURL rather than silently
// falling back to a guessed URL. Fill in API_BASE_URL_DEV in .env once a target exists — do not
// hardcode a URL here speculatively.
import { defineConfig } from '@playwright/test';
import { baseConfig } from './base.config';

export default defineConfig({
  ...baseConfig,
  use: {
    ...baseConfig.use,
    baseURL: process.env.API_BASE_URL_DEV, // intentionally undefined until a dev target exists
  },
});
