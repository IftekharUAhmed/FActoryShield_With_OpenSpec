using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Abstractions.Notifications;

/// <summary>
/// Outbound notification boundary (PRD §14). Implementations decide which
/// channels are wired (InApp, Email, Push, SMS). The Hangfire worker retries
/// failed deliveries against the persisted delivery log.
/// </summary>
public interface INotificationDeliveryService
{
    /// <summary>
    /// Sends a single notification. The implementation MUST be idempotent —
    /// callers may retry the same <see cref="NotificationEnvelope"/> safely.
    /// Throws <see cref="InvalidOperationException"/> when delivery cannot
    /// proceed (no enabled channel, missing config, etc.).
    /// </summary>
    Task<NotificationDeliveryReceipt> DeliverAsync(
        NotificationEnvelope envelope,
        CancellationToken cancellationToken = default);
}

public sealed record NotificationEnvelope(
    Guid RecipientUserId,
    NotificationKind Kind,
    NotificationSeverity Severity,
    string Subject,
    string Body,
    string? IncidentReference = null,
    Guid? IncidentId = null,
    Guid? CapaId = null);

public sealed record NotificationDeliveryReceipt(
    Guid NotificationId,
    string Channel,
    Domain.Enums.NotificationDeliveryStatus Status,
    string? ErrorMessage = null);
