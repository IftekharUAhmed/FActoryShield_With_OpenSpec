---
stepsCompleted: ['step-01-preflight', 'step-02-select-framework', 'step-03-scaffold-framework', 'step-04-docs-and-scripts', 'step-05-validate-and-summary']
lastStep: 'step-05-validate-and-summary'
lastSaved: '2026-07-08'
---

**⚠️ Archival note, added 2026-07-15:** `src/Backend` and `openspec/` (all file paths referenced below) were removed from the active repo during a restructure to a BMAD-planning-only layout. Both are preserved on the `archive/original-project-structure` branch. This document is kept as a historical work log, not edited to remove the now-archived paths.

# Framework Setup Progress

## Step 1: Preflight Checks

**Detected stack:** `backend` (.NET)

**Project type:** .NET 10.0, Clean Architecture solution (`src/Backend/FactoryShield.slnx`)

- `FactoryShield.Api` — Microsoft.NET.Sdk.Web, MediatR 12.4.1, Swashbuckle 7.0.0, JWT Bearer auth, EF Core 9.0.0, Serilog, StackExchange.Redis
- `FactoryShield.Application` — command/query handlers (Auth, Admin, Qr, Governance, Approvals, Resolver, Incidents, Reports)
- `FactoryShield.Domain` — entities/enums (Incident, Asset, Investigation, CorrectiveAction, AppUser, Role, etc.)
- `FactoryShield.Infrastructure` — EF Core persistence, repositories, Identity (JWT issuer), Redis rate limiter

**Existing test framework:** None found. No `*.Tests` project, no xunit/nunit/mstest package references, no `conftest.py`-equivalent.

**Prerequisite validation:** PASS — backend manifests present (4 `.csproj` files), no conflicting test framework config.

**Environment note:** `dotnet` CLI is **not installed** on this machine (not on PATH, not found via `mdfind`). Per user decision, proceeding by authoring test project files manually (csproj, fixtures, helpers). User will run `dotnet restore` / `dotnet build` / `dotnet test` themselves to verify — cannot be validated in this session.

**Architecture context found:**
- `docs/FACTORYSHIELD_PRD.md`, `openspec/specs/FACTORYSHIELD_PRD.md`
- Prior TEA output: `_bmad-output/test-artifacts/test-design-architecture.md` — critical risks already identified: **SEC-1** (RBAC + confidentiality enforcement), **DATA-1** (offline sync / duplicate incident prevention), **OPS-1** (RTO/RPO and backup targets), plus high-priority risks SEC-3, DATA-2, DATA-3, BUS-1, PERF-1, TECH-1, OPS-2 (score 6 each). This should inform test priorities during framework scaffolding.

**Auth requirements:** JWT Bearer authentication (`Microsoft.AspNetCore.Authentication.JwtBearer`), custom `JwtTokenIssuer` in Infrastructure/Identity.

## Step 2: Framework Selection

**Selected: xUnit** (default for C#/.NET, `config.test_framework` was `auto`).

**Rationale:** Idiomatic for modern .NET 10 Clean Architecture solutions — attribute-based `[Fact]`/`[Theory]` syntax, first-class async/await support, integrates cleanly with `Microsoft.EntityFrameworkCore.InMemory` or Testcontainers for Infrastructure-layer persistence tests, and pairs naturally with MediatR handler unit tests in the Application layer. NUnit/MSTest considered but not selected — no existing team convention or legacy codebase pulling toward either.

## Step 3: Scaffold Framework

**Mode:** sequential (no subagent/agent-team orchestration used for this file-authoring task).

**Project created:** `src/Backend/tests/FactoryShield.Tests/FactoryShield.Tests.csproj`, added to `FactoryShield.slnx`. `src/Backend/global.json` pins the SDK (`10.0.100`, `rollForward: latestFeature`).

**Packages:** Microsoft.NET.Test.Sdk 17.12.0, xunit 2.9.2, xunit.runner.visualstudio 2.8.2, coverlet.collector 6.0.2, FluentAssertions 6.12.1, Moq 4.20.72, Bogus 35.6.1, Microsoft.AspNetCore.Mvc.Testing 9.0.0, Testcontainers.PostgreSql 3.10.0.

**Directory structure:**

```
Unit/Domain/, Unit/Application/     — pure/mocked unit tests
Integration/                        — real-Postgres repository tests (IntegrationTestBase)
Api/                                — WebApplicationFactory endpoint tests (ApiTestBase)
Fixtures/                           — PostgresContainerFixture, DatabaseCollection, FactoryShieldWebAppFactory
Helpers/                            — JwtTestTokenFactory
TestData/Factories/                 — UserFactory, IncidentFactory (Bogus-based, override pattern)
```

**Fixtures & isolation strategy:** One shared Testcontainers Postgres per xUnit collection (migrations applied once). `IntegrationTestBase` wraps each test in a transaction rolled back on teardown (fast, leak-proof). `ApiTestBase` builds a `FactoryShieldWebAppFactory` per test class against the same container; API-level tests rely on collision-free factory data instead of rollback (no ambient transaction available through the app's own DI-scoped DbContext).

**Sample tests:** `IncidentTests` (domain invariants — claim/status transitions), `DemoLoginCommandHandlerTests` (Moq-mocked MediatR handler, covers valid/invalid credentials, inactive user, persona resolution), `IncidentRepositoryTests` (real-Postgres round-trip, unique-reference constraint, idempotency-key lookup — DATA-1 risk area), `HealthEndpointTests` (smoke test), `AuthEndpointTests` (demo-login + RBAC enforcement — SEC-1 risk area).

**Bugs found and fixed post-scaffold (user-reported, both traced and resolved):**

1. `FactoryShieldWebAppFactory` initially used only `ConfigureAppConfiguration` to point the app at the Testcontainers Postgres instance — this silently failed. `Program.cs` calls `AddFactoryShieldInfrastructure(builder.Configuration)` as a top-level statement *before* `builder.Build()`, eagerly reading the connection string into a closure; `ConfigureAppConfiguration` only takes effect at `Build()`-time, too late. Fixed via the standard WebApplicationFactory pattern: remove the `DbContextOptions<FactoryShieldDbContext>` descriptor in `ConfigureServices` and re-add it pointed at the real container connection string.
2. Same eager-capture bug, second instance: `AddJwtBearer`'s `TokenValidationParameters` (signing key/issuer/audience) is built from local vars read once from configuration in `Program.cs`, independent of `IOptions<JwtOptions>` (which *is* lazy and unaffected). Fixed via `services.PostConfigure<JwtBearerOptions>(...)` in `ConfigureServices`, which runs after `AddJwtBearer`'s own `Configure` callback.
3. `AuthEndpointTests.SeedUserAsync` always inserted a new `Role` row; `Role.Name` has a unique index and the Postgres container is shared across the whole test class, so two tests seeding the same role name collided. Fixed by looking the role up first and only creating it if missing.

**Verification:** User ran `dotnet test` locally — **22/22 tests passing** (this agent has no `dotnet` CLI available in its own environment and could not run tests directly; all verification was done by the user).

## Step 4: Documentation & Scripts

**`tests/README.md`** created at `src/Backend/tests/FactoryShield.Tests/README.md` — setup, running tests (full/by-layer/single/coverage), architecture overview, the shared-container isolation rationale, the WebApplicationFactory eager-config-capture gotcha (in detail, so it doesn't get rediscovered the hard way again), best practices applied, CI integration snippet, and a troubleshooting section seeded directly from the three bugs found in Step 3.

**Build/test scripts:** `src/Backend/Makefile` added with `restore`, `build`, `test`, `test-unit`, `test-integration`, `test-api`, `test-coverage` targets (idiomatic C#/.NET path per workflow: CI scripts/Makefile rather than package.json).

## Step 5: Validate & Summary

**Validation against `checklist.md`** (adapted — checklist is written for Playwright/Cypress frontend projects; backend-equivalent mapping applied, N/A items noted):

| Area | Status |
|---|---|
| Preflight (stack detection, manifest read, no conflicts) | ✅ Pass |
| Framework selection justified & user-confirmable | ✅ Pass (xUnit, rationale given) |
| Directory structure (`tests/` + support-equivalent: Fixtures/, Helpers/, TestData/) | ✅ Pass |
| Config correctness (csproj, global.json) | ✅ Pass — user-verified via `dotnet test` |
| Fixtures/factories created, follow override + auto-cleanup pattern | ✅ Pass (PostgresContainerFixture, UserFactory, IncidentFactory) |
| Sample tests demonstrate fixtures + factories + explicit assertions | ✅ Pass (5 test classes, 22 tests) |
| Docs (README) + CI-ready scripts (Makefile) | ✅ Pass |
| No hardcoded credentials/secrets | ✅ Pass — test-only JWT secret is clearly labeled, not a real secret |
| Playwright/Cypress-specific items (trace/screenshot/video config, data-testid selectors, mergeTests, `.nvmrc`) | N/A — backend-only stack, no browser layer |
| Test execution validation | ✅ Pass — 22/22 passing, user-verified |

**Completion summary:**

- **Framework:** xUnit (Microsoft.NET.Test.Sdk 17.12.0 / xunit 2.9.2)
- **Artifacts created:** `FactoryShield.Tests.csproj`, `global.json`, `Makefile`, `tests/README.md`, `.env.example`, 5 test classes (22 tests total), 3 fixtures, 2 data factories, 1 JWT test helper, `.slnx` updated
- **Knowledge fragments applied:** `data-factories.md` (override pattern, unique-by-default data), `test-quality.md` (deterministic/isolated/explicit-assertions/self-cleaning), `fixture-architecture.md` (pure-function-first, single-concern fixtures — adapted from Playwright/TS to xUnit/C#)
- **Next steps for the user:** `cd src/Backend && dotnet restore` (already verified working), review `tests/README.md`, consider running the `*ci` workflow next to wire this into a CI/CD pipeline (Docker required for Integration/Api tests — flag this for the CI runner choice), then `*test-design` or `*atdd` for the next story.
