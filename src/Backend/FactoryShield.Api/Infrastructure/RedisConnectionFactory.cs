using StackExchange.Redis;

namespace FactoryShield.Api.Infrastructure;

/// <summary>
/// Wraps the <see cref="IConnectionMultiplexer"/> as a singleton so the entire
/// process shares one Redis connection (rate limiting, queues, in-app
/// notification backplane per PRD §14).
/// </summary>
public static class RedisConnectionFactory
{
    public static IConnectionMultiplexer Build(string connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException("Redis connection string is not configured. Set Redis:ConnectionString in appsettings.");

        var options = ConfigurationOptions.Parse(connectionString);
        options.AbortOnConnectFail = false;
        options.ConnectRetry = 3;

        return ConnectionMultiplexer.Connect(options);
    }
}
