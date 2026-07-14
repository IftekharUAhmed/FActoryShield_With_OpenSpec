namespace FactoryShield.Application.Abstractions.Notifications;

/// <summary>
/// Persistence boundary for the notification delivery log (PRD §14 — delivery
/// status and retries must be persisted). Implementations live in the
/// Infrastructure layer.
/// </summary>
public interface INotificationLog
{
    Task<NotificationEnvelope> CreateAsync(
        NotificationEnvelope envelope,
        CancellationToken cancellationToken = default);

    Task RecordDeliveryAsync(
        Guid notificationId,
        string channel,
        Domain.Enums.NotificationDeliveryStatus status,
        string? errorMessage = null,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns any notifications that previously failed and have retry budget
    /// remaining, oldest-first.
    /// </summary>
    Task<IReadOnlyList<NotificationRetryItem>> ListRetryableAsync(
        int maxRetries,
        int take = 50,
        CancellationToken cancellationToken = default);
}

public sealed record NotificationRetryItem(
    Guid NotificationId,
    Guid RecipientUserId,
    string Subject,
    string Body,
    string? IncidentReference,
    int AttemptCount,
    string? LastError);
