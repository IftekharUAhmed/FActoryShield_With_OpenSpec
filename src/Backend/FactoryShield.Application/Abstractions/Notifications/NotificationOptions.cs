namespace FactoryShield.Application.Abstractions.Notifications;

/// <summary>
/// Top-level notification settings — bound from the <c>Notifications</c>
/// configuration section. The Infrastructure layer decides which channels are
/// actually configured (PRD §14).
/// </summary>
public sealed class NotificationOptions
{
    public const string SectionName = "Notifications";

    /// <summary>
    /// Comma-separated channel list to enable — any of <c>InApp</c>, <c>Email</c>,
    /// <c>Push</c>, <c>Sms</c>. When empty, InApp is the only channel used.
    /// </summary>
    public string[] EnabledChannels { get; set; } = new[] { "InApp" };

    /// <summary>
    /// Trigger matrix that gates which incident lifecycle events fire which
    /// notification kinds. Defaults are conservative; production must tune.
    /// </summary>
    public Dictionary<string, string[]> TriggerMatrix { get; set; } = new(StringComparer.OrdinalIgnoreCase);

    /// <summary>
    /// Maximum number of retry attempts before a delivery is marked Failed.
    /// </summary>
    public int MaxRetryAttempts { get; set; } = 5;

    /// <summary>
    /// Backoff in seconds applied between retries (exponential by retry index).
    /// </summary>
    public int RetryBackoffSeconds { get; set; } = 30;
}
