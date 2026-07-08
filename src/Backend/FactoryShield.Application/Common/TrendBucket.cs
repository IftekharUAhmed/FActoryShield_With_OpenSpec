namespace FactoryShield.Application.Common;

/// <summary>
/// Centralized trend-bucket key formatter. Keeps the dashboard, reports, and
/// timeline-aggregation queries on a single bucket key so a future timezone or
/// format change surfaces here at compile time.
/// </summary>
public static class TrendBucket
{
    public const string Format = "yyyy-MM-dd";

    public static string Of(DateTime utc) => utc.ToString(Format);
}