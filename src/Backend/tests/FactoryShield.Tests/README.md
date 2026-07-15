# FactoryShield.Tests

xUnit test suite for the FactoryShield .NET backend (Api / Application / Domain / Infrastructure). Covers domain unit tests, MediatR handler unit tests, EF Core repository integration tests (real Postgres via Testcontainers), and full-pipeline API tests (`WebApplicationFactory`).

## Setup

Requires:

- .NET 10 SDK (pinned in `src/Backend/global.json`)
- Docker (or another Testcontainers-compatible engine) running locally — `Integration/` and `Api/` tests spin up a real, ephemeral Postgres container automatically. Nothing else needs to be running; there's no dependency on your local dev Postgres/Redis.

```bash
cd src/Backend
dotnet restore
```

`Unit/` tests have no external dependencies (no Docker required) and run in milliseconds.

## Running Tests

```bash
# everything
dotnet test

# one layer at a time
dotnet test --filter "FullyQualifiedName~Unit"
dotnet test --filter "FullyQualifiedName~Integration"
dotnet test --filter "FullyQualifiedName~Api"

# single test
dotnet test --filter "FullyQualifiedName~DemoLoginCommandHandlerTests.Handle_returns_token_and_resolves_persona_for_valid_credentials"

# with coverage (coverlet.collector)
dotnet test --collect:"XPlat Code Coverage"
```

Debugging: run `dotnet test` from the IDE's test explorer (Rider/VS/VS Code) to set breakpoints, or attach with `dotnet test --filter <name>` plus a debugger attach for CLI-only environments.

## Architecture

```
Unit/
  Domain/          Pure aggregate/entity tests — no DB, no HTTP (e.g. IncidentTests)
  Application/      MediatR handler tests with Moq-mocked abstractions (e.g. DemoLoginCommandHandlerTests)
Integration/
  IntegrationTestBase.cs   Base class: one shared Postgres container per test run,
                           each test wrapped in a transaction that's rolled back on teardown
  *RepositoryTests.cs      Repository tests against real Npgsql/Postgres semantics
Api/
  ApiTestBase.cs            Base class: builds a FactoryShieldWebAppFactory against the
                             shared container, exposes an HttpClient and a Services scope
  *EndpointTests.cs         Full pipeline: auth, middleware, controllers, MediatR
Fixtures/
  PostgresContainerFixture.cs   Testcontainers Postgres, shared per test collection (xUnit ICollectionFixture)
  FactoryShieldWebAppFactory.cs WebApplicationFactory<Program> wired to the container (see note below)
Helpers/
  JwtTestTokenFactory.cs        Mints JWTs the test host trusts, for testing protected endpoints directly
TestData/Factories/
  UserFactory.cs, IncidentFactory.cs   Bogus-based factories with sensible defaults + explicit overrides
```

### Why one shared Postgres container?

Starting a container per test would make the suite slow. Instead:

- `PostgresContainerFixture` starts **one** container per test collection and applies migrations **once**.
- `Integration/` tests get per-test isolation via `IntegrationTestBase`, which wraps each test in a transaction rolled back on teardown — fast and leak-proof.
- `Api/` tests go through the app's own DI-scoped `DbContext` (no ambient transaction to hook into), so they rely on **factory-generated, collision-free data** (unique usernames/references per test) instead of rollback. Shared reference data (like `Role` rows, which have a unique index on `Name`) must be looked-up-then-created, never blindly inserted — see `AuthEndpointTests.SeedUserAsync` for the pattern.

### A note on WebApplicationFactory and configuration overrides

`FactoryShieldWebAppFactory` does **not** just override `IConfiguration` — that alone isn't enough here. `Program.cs` reads several configuration values (the DB connection string, the JWT signing key/issuer/audience) into local variables **before** `builder.Build()` runs, and burns them into closures (`AddDbContext`, `AddJwtBearer`). By the time `WebApplicationFactory.ConfigureAppConfiguration` takes effect (at `Build()`-time), those closures have already captured the real `appsettings(.Development).json` values. `FactoryShieldWebAppFactory` works around this by removing/re-adding the `DbContextOptions` descriptor and using `PostConfigure<JwtBearerOptions>` — both documented in that file's header comment. If you add a new eagerly-read config value to `Program.cs`, you'll likely need the same treatment.

## Best Practices Applied

- **Factories over hardcoded data** — `UserFactory`/`IncidentFactory` generate unique data by default; tests override only what they care about. Prevents parallel-run collisions and keeps test intent explicit.
- **Real Postgres for Integration tests, not EF Core InMemory** — InMemory doesn't enforce unique indexes/constraints, which is exactly what the DATA-1 risk area (offline sync / duplicate incident prevention) depends on.
- **Explicit assertions** — `expect`/`Should()` calls stay in the test body, not buried in helpers.
- **Deterministic** — no `Thread.Sleep`, no conditional test flow; async waits are real awaits on real calls.
- **Self-cleaning** — `IntegrationTestBase` rolls back its transaction every time; `ApiTestBase` disposes its `WebApplicationFactory`/`HttpClient` per test class.

See the TEA knowledge base for the underlying principles: `data-factories.md`, `test-quality.md`, `fixture-architecture.md` (adapted here from Playwright/TS idioms to xUnit/C#).

## CI Integration

Any CI runner needs Docker available (GitHub Actions `ubuntu-latest` has it by default) for `Integration/`/`Api/` tests. Minimal step:

```yaml
- uses: actions/setup-dotnet@v4
  with:
    dotnet-version: '10.0.x'
- run: dotnet restore src/Backend/FactoryShield.slnx
- run: dotnet test src/Backend/FactoryShield.slnx --collect:"XPlat Code Coverage"
```

Run `*ci` (the TEA CI workflow) to scaffold a full pipeline with this wired in.

## Troubleshooting

**"Docker not found" / container fails to start** — Integration/Api tests need Docker (or Colima/Podman with the Testcontainers Docker-compat socket) running locally and in CI.

**"role 'postgres' does not exist" or similar connecting to `localhost:5432`** — a config override isn't taking effect; something in `Program.cs` is reading configuration eagerly before `WebApplicationFactory` applies its overrides. See the note above.

**401 on a protected endpoint despite a token from `JwtTestTokenFactory`** — check that `FactoryShieldWebAppFactory.TestJwtSecret/Issuer/Audience` match what `JwtTestTokenFactory` signs with (they're defined together in `FactoryShieldWebAppFactory` on purpose) and that the JWT Bearer `PostConfigure` block hasn't been removed.

**Duplicate-key errors seeding reference data (roles, factories, etc.)** — look the row up first, only create if missing. The Postgres container is shared across a whole test class/collection.
