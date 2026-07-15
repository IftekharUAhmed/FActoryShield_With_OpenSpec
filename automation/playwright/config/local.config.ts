// Local environment config. baseURL matches the *actually discovered* launchSettings.json http
// profile that lived at src/Backend/FactoryShield.Api/Properties/launchSettings.json — not invented.
//
// ARCHIVAL NOTE (2026-07-15): src/Backend no longer exists in the active repo (removed during the
// BMAD-planning-only restructure; preserved on archive/original-project-structure). This config's
// default value is a historical record of that backend's discovered local port, kept as-is per the
// restructure's own scope — it will need the backend restored or rebuilt before it's usable again.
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
