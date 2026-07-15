# FactoryShield Test Automation

**Status as of this writing: Phase 1 (Automation Planning) complete. Phase 2 and Phase 3 not started.** See `_bmad-output/test-artifacts/automation-summary.md` for the full phased plan and trigger conditions — do not start writing real spec files until you've confirmed the relevant trigger condition is actually met.

**⚠️ Remote tracking note, added 2026-07-15:** the project was restructured to a BMAD-planning-only layout on the `refactor/project-restructure` branch, pushed to `origin` and tracked separately from `main` (not merged — see `main` for the original layout). `src/Backend` and `src/Frontend` were removed from this branch's working tree and are preserved on the `archive/original-project-structure` branch, also pushed to `origin`. Every path reference below (`src/Backend/...`) describes that archived codebase, not anything present in the current working tree. This planning content stays as-is per the restructure's own scope (references updated, not rewritten) — Phase 2/3 will need to be re-anchored to wherever the application code lives when work on it resumes, whether that's a restore from the archive branch or a fresh build.

## What this directory is

The Playwright-based automation project for FactoryShield's backend (and, later, frontend). It currently contains **config, fixtures, and structure only — zero executable tests.** That's deliberate: no deployed/reproducible environment exists yet (Phase 2 blocker) and no Figma access or frontend stories exist yet (Phase 3 blocker). Writing real specs against either would mean generating plausible-looking automation that either can't run or is built on guessed UI structure — exactly what BMAD's `confidence-gate.md` discipline exists to prevent.

## Before you touch this directory

Read these, in this order, all under `_bmad-output/test-artifacts/`:

1. `automation-summary.md` — where we are, what's blocking Phase 2/3, and the exact trigger condition for each.
2. `test-automation-classification.md` — every one of the 229 manual test cases, classified (API/UI/Manual/Out-of-scope). This is Phase 2/3's raw material.
3. `automation-backlog.md` — the classification above, phased and priority-ordered. Start here when Phase 2 actually begins.
4. `page-object-model-planning.md` and `locator-inventory-template.md` — provisional, explicitly marked incomplete pending Figma. Do not populate real selectors into these without having actually explored the live app or read the Figma file — see `docs/conventions.md`'s confidence-gate section.
5. `../figma-utilization-playbook.md` — what to do once Figma access is granted. Not yet executed.

## Directory layout

```
automation/
  package.json, tsconfig.json, .env.example
  playwright.config.ts              # env selector — see docs/environment-setup.md
  playwright/config/                # base + per-environment configs (local usable, dev/staging TBD)
  fixtures/factories/                # data factories, epics.md field names only, no app calls
  fixtures/support/api-client.ts    # generic JWT-auth wrapper, no hardcoded endpoint paths
  tests/api/                        # Phase 2 target — empty, structure + naming convention only
  tests/e2e/                        # Phase 3 target — empty, zero backlog items today
  docs/environment-setup.md
  docs/conventions.md
```

## Quick facts a future session needs without re-deriving them

- **Local dev exists but isn't one-command.** `dotnet run` serves the API at `http://localhost:5137` (confirmed in `src/Backend/FactoryShield.Api/Properties/launchSettings.json`), but requires Postgres + Redis running locally matching the hardcoded dev connection strings in `appsettings.json`. No `docker-compose.yml` exists in this repo. Closing that gap is the fastest realistic way to unblock Phase 2 — see `automation-summary.md`.
- **The backend's own xUnit suite already uses Testcontainers.PostgreSql** (`src/Backend/tests/FactoryShield.Tests/FactoryShield.Tests.csproj`) to spin up ephemeral Postgres for integration tests. That's a different mechanism from this Playwright layer (in-process test host vs. real HTTP calls to a running server), but it's proof ephemeral-container infra is already a proven pattern in this codebase.
- **Every one of the 229 manual test cases is API-level today.** Zero UI Automation Candidates exist. This isn't an oversight — every epic in `epics.md` is explicitly scoped backend-only, frontend blocked pending Figma.
- **Test ID convention**: `{EPIC}.{STORY}-{LEVEL}-{SEQ}` (from BMAD's `test-levels-framework.md`, not invented here), joined back to the manual `TC-{epic}.{story}-{seq}` ID inside each spec's test title. Full explanation in `docs/conventions.md`.

## What NOT to do here yet

- Don't write a real `.spec.ts` file in `tests/api/` or `tests/e2e/` until the relevant Phase's trigger condition (see `automation-summary.md`) is actually met.
- Don't guess a locator, a `data-testid`, or a screen name into `page-object-model-planning.md` or `locator-inventory-template.md`. Both are explicitly TBD pending Figma.
- Don't hardcode a `dev` or `staging` `baseURL` into `playwright/config/dev.config.ts` / `staging.config.ts` — they're intentionally left with no default so a misconfigured run fails loudly instead of silently hitting the wrong target.
