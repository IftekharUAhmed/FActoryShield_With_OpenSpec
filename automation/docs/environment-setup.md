# Environment Setup

**⚠️ Archival note, added 2026-07-15:** `src/Backend` no longer exists in the active repo — it was removed during a restructure to a BMAD-planning-only layout and is preserved on the `archive/original-project-structure` branch. Everything below describes that archived codebase's setup and is kept as a historical/future reference, not a runnable procedure against the current working tree. To act on it, first restore the backend (`git checkout archive/original-project-structure -- src/Backend`, or rebuild it) before following these steps.

## Local (usable today, manually)

1. Provision Postgres and Redis matching `src/Backend/FactoryShield.Api/appsettings.json`'s hardcoded dev values: `Host=localhost;Port=5432;Database=factoryshield__dev;Username=postgres;Password=factoryshield_dev`, Redis at `localhost:6379`. (Yes, these are committed secrets — that's the confirmed gap Epic 9 Story 9.1's test cases exist to close. Don't "fix" it by editing `appsettings.json` as a side effect of automation work; that's a separate backend change with its own review.)
2. `dotnet run --project src/Backend/FactoryShield.Api` (or the `https` launch profile) — serves at `http://localhost:5137` / `https://localhost:7238` per `Properties/launchSettings.json`.
3. `cd automation && cp .env.example .env` — `TEST_ENV=local` is the default; `API_BASE_URL_LOCAL` already matches step 2's port unless you override it.
4. `npm install` (not run as part of this planning pass — do it yourself before Phase 2 work).

**Gap to close before this is genuinely one-command:** no `docker-compose.yml` exists anywhere in this repo to stand up Postgres + Redis automatically. `src/Backend/tests/FactoryShield.Tests/FactoryShield.Tests.csproj` already depends on `Testcontainers.PostgreSql`, proving ephemeral-container infra is an established pattern here — extending it to a docker-compose file for this Playwright layer is a small, precedented follow-up, not attempted in this planning pass since it's backend/infra work outside "planning artifacts only."

## Dev / Staging (not usable yet)

No shared dev or staging deployment exists. `playwright/config/dev.config.ts` and `staging.config.ts` are placeholders with no default `baseURL` — they will fail fast (undefined baseURL) rather than silently pointing at a guessed URL if run today. Fill in `API_BASE_URL_DEV` / `API_BASE_URL_STAGING` in `.env` once real targets exist; do not add a hardcoded default to the config files themselves.

## Auth

FactoryShield uses JWT bearer auth via a demo-login endpoint (no real IdP — established earlier in this project's session history, not this document's invention). `fixtures/support/api-client.ts` wraps this, but the demo-login endpoint's exact path is a required constructor argument, not hardcoded — it isn't written down anywhere in `epics.md` or the manual test cases (they're deliberately written at workflow-action level, not literal endpoint paths). Confirm the real path against the running API (e.g. its OpenAPI/Swagger document, if one exists) before Phase 2 implementation, and record it here once confirmed.

## CI (not wired yet)

See `_bmad-output/test-artifacts/automation-summary.md`'s BMAD methodology mapping — `bmad-testarch-ci` is the skill to run once a pipeline target exists. Not run in this pass.
