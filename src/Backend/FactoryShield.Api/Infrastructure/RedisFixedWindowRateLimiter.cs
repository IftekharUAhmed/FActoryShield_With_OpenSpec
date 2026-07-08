using System.Threading.RateLimiting;

namespace FactoryShield.Api.Infrastructure;

/// <summary>
/// Factory helpers for ASP.NET Core <see cref="RateLimiter"/> policies. Redis
/// is the distributed store for rate-limit counters and queues (PR-3:
/// "Redis for rate limiting and queues"); the framework-supplied
/// <see cref="FixedWindowRateLimiter"/> is wired in Program.cs against the
/// shared <c>IConnectionMultiplexer</c>.
/// </summary>
public static class RateLimitingPolicies
{
    public const string FixedWindow = "fs-fixed-window";

    /// <summary>
    /// Default dev policy: 100 requests / minute, partitioned by remote IP.
    /// Production profiles tighten this per factory / role.
    /// </summary>
    public static FixedWindowRateLimiterOptions DevFixedWindow() => new()
    {
        PermitLimit = 100,
        Window = TimeSpan.FromMinutes(1),
        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
        QueueLimit = 0,
        AutoReplenishment = true
    };
}
