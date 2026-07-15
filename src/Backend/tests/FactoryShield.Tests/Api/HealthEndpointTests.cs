using System.Net;
using FactoryShield.Tests.Fixtures;
using FluentAssertions;
using Xunit;

namespace FactoryShield.Tests.Api;

/// <summary>Smoke test: confirms the full host boots and the pipeline (middleware, DI, migrations) works end to end.</summary>
public sealed class HealthEndpointTests : ApiTestBase
{
    public HealthEndpointTests(PostgresContainerFixture fixture) : base(fixture)
    {
    }

    [Fact]
    public async Task GET_health_returns_200_and_Healthy_status()
    {
        var response = await Client.GetAsync("/health");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await response.Content.ReadAsStringAsync();
        body.Should().Contain("Healthy");
    }
}
