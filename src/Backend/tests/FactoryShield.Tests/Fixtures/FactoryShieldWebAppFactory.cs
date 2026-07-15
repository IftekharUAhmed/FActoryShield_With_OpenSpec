using System.Text;
using FactoryShield.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace FactoryShield.Tests.Fixtures;

/// <summary>
/// WebApplicationFactory for full API-level tests (real ASP.NET Core pipeline:
/// auth, middleware, controllers, MediatR). Points the app at the shared
/// Testcontainers Postgres instance instead of the local dev database.
///
/// IMPORTANT — two independent eager-configuration-capture bugs live in Program.cs,
/// and ConfigureAppConfiguration cannot fix either of them (it only affects consumers
/// that re-read IConfiguration lazily, e.g. IOptions&lt;T&gt;):
///
/// 1. DbContext connection string: AddFactoryShieldInfrastructure(builder.Configuration)
///    runs as a top-level statement BEFORE builder.Build(), and reads
///    configuration.GetConnectionString("FactoryShieldDb") into a local variable that
///    gets captured in the AddDbContext options closure. Fixed below by removing the
///    DbContextOptions descriptor Program.cs registered and re-adding it in
///    ConfigureServices, which runs against the same IServiceCollection AFTER
///    Program.cs's own builder.Services calls have already executed.
///
/// 2. JWT Bearer signing key: AddJwtBearer's TokenValidationParameters is built from
///    local vars (jwtSecret/jwtIssuer/jwtAudience) read once from builder.Configuration
///    at the top of Program.cs and captured into the AddJwtBearer(options => ...)
///    closure — this is a SEPARATE code path from JwtOptions/IOptions&lt;JwtOptions&gt;
///    (which JwtTokenIssuer consumes lazily and correctly). Fixed below via
///    services.PostConfigure&lt;JwtBearerOptions&gt;, which runs after AddJwtBearer's own
///    Configure callback and can safely overwrite the already-built
///    TokenValidationParameters with the test signing key/issuer/audience.
///
/// Known limitation: Redis is NOT containerized here (kept scaffold-scope small).
/// The host connects with AbortOnConnectFail = false so it still boots without a
/// local Redis, but any endpoint that actively depends on the Redis-backed rate
/// limiter or SignalR backplane will fail at request time unless a Redis instance
/// is running at Redis:ConnectionString (default localhost:6379).
/// Add Testcontainers.Redis here if/when a test needs full rate-limiter coverage.
/// </summary>
public sealed class FactoryShieldWebAppFactory : WebApplicationFactory<Program>
{
    private readonly string _connectionString;

    /// <summary>Fixed secret so JwtTestTokenFactory can mint tokens this host accepts.</summary>
    public const string TestJwtSecret = "test-only-secret-do-not-use-in-prod-32b!!";
    public const string TestJwtIssuer = "FactoryShield";
    public const string TestJwtAudience = "FactoryShield.Clients";

    public FactoryShieldWebAppFactory(PostgresContainerFixture postgres) =>
        _connectionString = postgres.ConnectionString;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");

        // JwtOptions binds lazily from the live ConfigurationManager on first IOptions<T>
        // access, so this override (unlike the connection string) does take effect.
        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Secret"] = TestJwtSecret,
                ["Jwt:Issuer"] = TestJwtIssuer,
                ["Jwt:Audience"] = TestJwtAudience,
            });
        });

        builder.ConfigureServices(services =>
        {
            // Replace the DbContextOptions Program.cs already registered (pointing at
            // appsettings' local dev Postgres) with one pointed at the real, running
            // Testcontainers instance for this test run.
            var descriptor = services.SingleOrDefault(
                d => d.ServiceType == typeof(DbContextOptions<FactoryShieldDbContext>));
            if (descriptor is not null) services.Remove(descriptor);

            services.AddDbContext<FactoryShieldDbContext>(options =>
                options.UseNpgsql(_connectionString, npg =>
                    npg.MigrationsAssembly(typeof(FactoryShieldDbContext).Assembly.GetName().Name)));

            // Overwrite the JWT Bearer TokenValidationParameters Program.cs already built
            // from the real appsettings secret. PostConfigure runs after AddJwtBearer's
            // own Configure callback for this scheme, so it lands last and wins.
            services.PostConfigure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme, options =>
            {
                options.TokenValidationParameters.IssuerSigningKey =
                    new SymmetricSecurityKey(Encoding.UTF8.GetBytes(TestJwtSecret));
                options.TokenValidationParameters.ValidIssuer = TestJwtIssuer;
                options.TokenValidationParameters.ValidAudience = TestJwtAudience;
            });
        });
    }
}
