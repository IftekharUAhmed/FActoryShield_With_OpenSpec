namespace FactoryShield.Application.Common;

/// <summary>
/// Numerically safe aggregation helpers. The Governance dashboard reads every
/// rate, percentage, and average off a possibly-empty dataset, so all ratios
/// MUST funnel through these helpers to avoid <see cref="System.DivideByZeroException"/>
/// turning a benign "no incidents yet" state into HTTP 500.
/// </summary>
public static class MathHelpers
{
    /// <summary>
    /// Returns <paramref name="numerator"/> / <paramref name="denominator"/>, or
    /// <paramref name="fallback"/> when the denominator is non-positive. Use
    /// this for ratio / rate KPIs that may legitimately be zero (e.g. ClosureRate
    /// when no incidents exist).
    /// </summary>
    public static double SafeDivide(double numerator, double denominator, double fallback = 0d)
    {
        if (double.IsNaN(numerator) || double.IsNaN(denominator) || double.IsInfinity(numerator) || double.IsInfinity(denominator))
            return fallback;
        if (denominator <= 0d) return fallback;
        return numerator / denominator;
    }

    /// <summary>
    /// Integer-flavored safe ratio. Returns 0 when the denominator is zero or negative.
    /// </summary>
    public static double SafeRatio(int numerator, int denominator)
    {
        if (denominator <= 0) return 0d;
        return (double)numerator / denominator;
    }

    /// <summary>
    /// Renders a ratio as a rounded percentage string (e.g. "73%") and falls
    /// back to <paramref name="fallbackLabel"/> when the denominator is empty.
    /// </summary>
    public static string SafePercent(int numerator, int denominator, string fallbackLabel = "0%")
    {
        if (denominator <= 0) return fallbackLabel;
        var pct = (double)numerator / denominator * 100d;
        return $"{Math.Round(pct, 0)}%";
    }

    /// <summary>
    /// Returns the average of <paramref name="samples"/> as seconds, or 0 when the
    /// collection is empty. Used for AverageResolutionTime and similar empty-safe
    /// averages.
    /// </summary>
    public static double SafeAverageSeconds(IEnumerable<double> samples)
    {
        if (samples is null) return 0d;
        var list = samples as IReadOnlyCollection<double> ?? samples.ToList();
        return list.Count == 0 ? 0d : list.Average();
    }
}
