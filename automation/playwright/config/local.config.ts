// Local environment config. baseURL matches the *actually discovered* launchSettings.json http
// profile in src/Backend/FactoryShield.Api/Properties/launchSettings.json — not invented.
//
// Requires a developer to have Postgres + Redis running locally matching the connection strings
// in FactoryShield.Api/appsettings.json, and to run `dotnet run` (or the https profile) themselves.
// No webServer auto-start block by design — see playwright.config.ts's top comment.
import { defineConfig } from '@playwright/test';
import { baseConfig } from './base.config';

export default defineConfig({
  ...baseConfig,
  use: {
    ...baseConfig.use,
    baseURL: process.env.API_BASE_URL_LOCAL || 'http://localhost:5137',
  },
});
