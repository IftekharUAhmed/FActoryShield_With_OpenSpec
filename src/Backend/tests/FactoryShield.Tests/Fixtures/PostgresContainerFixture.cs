using FactoryShield.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Testcontainers.PostgreSql;
using Xunit;

namespace FactoryShield.Tests.Fixtures;

/// <summary>
/// Spins up a single real Postgres container (via Testcontainers) for the whole
/// test collection and applies EF Core migrations once. Individual tests get
/// isolation from <see cref="IntegrationTestBase"/>, which wraps each test in a
/// transaction that is rolled back on teardown — this keeps the container/migration
/// cost paid once per run instead of per test, while still preventing state leakage
/// between tests (PRD DATA-1 risk area: duplicate/offline-sync correctness depends
/// on tests running against real Postgres semantics, not EF Core InMemory).
/// </summary>
public sealed class PostgresContainerFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder()
        .WithImage("postgres:16-alpine")
        .WithDatabase("factoryshield_test")
        .WithUsername("postgres")
        .WithPassword("postgres")
        .Build();

    public string ConnectionString => _container.GetConnectionString();

    public async Task InitializeAsync()
    {
        await _container.StartAsync();

        var options = new DbContextOptionsBuilder<FactoryShieldDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        await using var db = new FactoryShieldDbContext(options);
        await db.Database.MigrateAsync();
    }

    public async Task DisposeAsync() => await _container.DisposeAsync();
}

[CollectionDefinition(Name)]
public sealed class DatabaseCollection : ICollectionFixture<PostgresContainerFixture>
{
    public const string Name = "Postgres Integration";
}
