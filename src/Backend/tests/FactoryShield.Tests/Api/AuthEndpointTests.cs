using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using FactoryShield.Infrastructure.Persistence;
using FactoryShield.Tests.Fixtures;
using FactoryShield.Tests.Helpers;
using FactoryShield.Tests.TestData.Factories;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace FactoryShield.Tests.Api;

/// <summary>
/// End-to-end auth coverage: demo-login credential validation and RBAC enforcement
/// on a protected endpoint. Directly exercises the SEC-1 critical risk area flagged
/// in test-design-architecture.md (RBAC + confidentiality enforcement).
/// </summary>
public sealed class AuthEndpointTests : ApiTestBase
{
    public AuthEndpointTests(PostgresContainerFixture fixture) : base(fixture)
    {
    }

    [Fact]
    public async Task DemoLogin_with_valid_credentials_returns_a_bearer_token()
    {
        var username = $"reporter-{Guid.NewGuid():N}";
        await SeedUserAsync(username, RoleName.Reporter);

        var response = await Client.PostAsJsonAsync("/api/v1/auth/demo-login", new { username, password = "demo1234" });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await response.Content.ReadFromJsonAsync<DemoLoginResponse>();
        body.Should().NotBeNull();
        body!.accessToken.Should().NotBeNullOrEmpty();
        body.user.roles.Should().Contain("Reporter");
    }

    [Fact]
    public async Task DemoLogin_with_wrong_password_returns_401()
    {
        var username = $"reporter-{Guid.NewGuid():N}";
        await SeedUserAsync(username, RoleName.Reporter);

        var response = await Client.PostAsJsonAsync("/api/v1/auth/demo-login", new { username, password = "wrong-password" });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Protected_endpoint_without_a_token_returns_401()
    {
        var response = await Client.GetAsync("/api/v1/incidents");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Protected_endpoint_with_a_valid_token_is_not_rejected_for_auth()
    {
        var token = JwtTestTokenFactory.IssueToken(Guid.NewGuid(), "resolver1", [RoleName.Resolver]);
        Client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var response = await Client.GetAsync("/api/v1/incidents");

        response.StatusCode.Should().NotBe(HttpStatusCode.Unauthorized);
        response.StatusCode.Should().NotBe(HttpStatusCode.Forbidden);
    }

    /// <summary>
    /// Roles are shared, uniquely-named reference data (unique index on Role.Name) —
    /// not per-test data. The Postgres container is shared across every test in this
    /// class (see ApiTestBase), so seeding a fresh Role row per test collides on that
    /// unique index. Look the role up first and only create it if it doesn't exist yet,
    /// same as the app's own seeding/admin flows would.
    /// </summary>
    private async Task SeedUserAsync(string username, RoleName roleName)
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();

        var user = UserFactory.Create(username: username);
        db.Users.Add(user);

        var role = await db.Roles.FirstOrDefaultAsync(r => r.Name == roleName);
        if (role is null)
        {
            role = new Role(roleName);
            db.Roles.Add(role);
        }

        db.UserRoles.Add(new UserRole(user, role));

        await db.SaveChangesAsync();
    }

    private sealed record DemoLoginResponse(string accessToken, string tokenType, DemoLoginUserResponse user);
    private sealed record DemoLoginUserResponse(Guid id, string username, string displayName, List<string> roles, string activePersona);
}
