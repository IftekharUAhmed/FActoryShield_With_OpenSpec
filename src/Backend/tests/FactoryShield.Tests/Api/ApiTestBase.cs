using FactoryShield.Tests.Fixtures;
using Xunit;

namespace FactoryShield.Tests.Api;

/// <summary>
/// Base class for full-pipeline API tests (real HTTP, auth, controllers, MediatR)
/// against the shared Testcontainers Postgres instance. Unlike
/// <see cref="Integration.IntegrationTestBase"/>, requests here run through the
/// app's own DI-scoped DbContext, so there's no ambient transaction to roll back —
/// tests must use factory-generated, collision-free data (see
/// TestData/Factories) rather than relying on isolation via rollback.
/// </summary>
[Collection(DatabaseCollection.Name)]
public abstract class ApiTestBase : IAsyncLifetime
{
    private readonly PostgresContainerFixture _postgres;
    private FactoryShieldWebAppFactory _factory = null!;

    protected HttpClient Client { get; private set; } = null!;

    /// <summary>Root DI container for the test host — use to create a scope for direct DB seeding.</summary>
    protected IServiceProvider Services => _factory.Services;

    protected ApiTestBase(PostgresContainerFixture postgres) => _postgres = postgres;

    public Task InitializeAsync()
    {
        _factory = new FactoryShieldWebAppFactory(_postgres);
        Client = _factory.CreateClient();
        return Task.CompletedTask;
    }

    public async Task DisposeAsync()
    {
        Client.Dispose();
        await _factory.DisposeAsync();
    }
}
