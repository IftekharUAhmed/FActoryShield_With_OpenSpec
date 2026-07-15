// Central config loader. Selects environment via TEST_ENV and fails fast if unrecognized.
// Pattern per BMAD tea knowledge fragment `playwright-config.md` (envConfigMap), not invented locally.
//
// PLANNING-PHASE NOTE: this file is safe to commit and safe to read, but running `playwright test`
// against it today will fail — no environment has a reachable, reproducible target yet (see
// automation-summary.md, Phase 2/3 trigger conditions). No webServer auto-start block is configured
// here deliberately: this phase's hard constraint is "do not scaffold any Playwright test that
// assumes a running application," and auto-starting the API is exactly that kind of assumption.
// A developer running Phase 2 work locally starts the API manually (see docs/environment-setup.md).

import { config as dotenvConfig } from 'dotenv';
import path from 'path';

dotenvConfig({ path: path.resolve(__dirname, '.env') });

const envConfigMap: Record<string, () => Promise<{ default: import('@playwright/test').PlaywrightTestConfig }>> = {
  local: () => import('./playwright/config/local.config'),
  dev: () => import('./playwright/config/dev.config'),
  staging: () => import('./playwright/config/staging.config'),
};

const environment = process.env.TEST_ENV || 'local';

if (!Object.keys(envConfigMap).includes(environment)) {
  // eslint-disable-next-line no-console
  console.error(`No configuration found for environment: ${environment}`);
  // eslint-disable-next-line no-console
  console.error(`Available environments: ${Object.keys(envConfigMap).join(', ')}`);
  process.exit(1);
}

// Top-level await requires ESM or a wrapping async IIFE under commonjs; Playwright's config loader
// supports async config files. This mirrors the envConfigMap pattern from playwright-config.md.
export default (async () => {
  const mod = await envConfigMap[environment]();
  return mod.default;
})();
