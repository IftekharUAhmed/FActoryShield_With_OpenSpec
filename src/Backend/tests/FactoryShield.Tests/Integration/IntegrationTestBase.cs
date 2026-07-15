using FactoryShield.Infrastructure.Persistence;
using FactoryShield.Tests.Fixtures;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Xunit;

namespace FactoryShield.Tests.Integration;

/// <summary>
/// Base class for repository/Infrastructure-layer tests. Each test runs inside its
/// own transaction against the shared <see cref="PostgresContainerFixture"/> container
/// and the transaction is rolled back in <see cref="DisposeAsync"/> — this gives
/// per-test isolation without re-creating the container or re-running migrations
/// for every test (fast) while still preventing state leakage between tests (safe).
/// </summary>
[Collection(DatabaseCollection.Name)]
public abstract class IntegrationTestBase : IAsyncLifetime
{
    private readonly PostgresContainerFixture _fixture;
    private IDbContextTransaction _transaction = null!;

    protected FactoryShieldDbContext Db { get; private set; } = null!;

    protected IntegrationTestBase(PostgresContainerFixture fixture) => _fixture = fixture;

    public async Task InitializeAsync()
    {
        var options = new DbContextOptionsBuilder<FactoryShieldDbContext>()
            .UseNpgsql(_fixture.ConnectionString)
            .Options;

        Db = new FactoryShieldDbContext(options);
        _transaction = await Db.Database.BeginTransactionAsync();
    }

    public async Task DisposeAsync()
    {
        await _transaction.RollbackAsync();
        await _transaction.DisposeAsync();
        await Db.DisposeAsync();
    }
}
