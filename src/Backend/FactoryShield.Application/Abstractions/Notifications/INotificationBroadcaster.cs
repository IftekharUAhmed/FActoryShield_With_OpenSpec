using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Abstractions.Notifications;

/// <summary>
/// Out-of-process push boundary for real-time SignalR notifications
/// (PRD §14). Implemented in the API composition root because SignalR's
/// <c>IHubContext</c> is an API-layer concern; handlers consume this
/// abstraction so the Application layer stays UI-free.
///
/// Implementations MUST:
///   - Build the payload from real data resolved before the broadcast — no
///     static, hard-coded, or fabricated payloads are allowed.
///   - Push per-recipient when <see cref="NotificationAudience.UserIds"/> is
///     non-empty so each target client sees the notification exactly once.
///   - Push per-role-group when <see cref="NotificationAudience.Roles"/> is
///     non-empty so all holders of that role (and not already covered by the
///     user list) receive the broadcast.
///   - Tolerate transient SignalR disconnects — the call MUST NOT roll back
///     the handler's DB writes. Failures are logged and the persistent
///     delivery log + the Hangfire retry worker remain the source of truth.
/// </summary>
public interface INotificationBroadcaster
{
    Task BroadcastAsync(
        NotificationAudience audience,
        NotificationKind kind,
        NotificationSeverity severity,
        string title,
        string body,
        string? incidentReference = null,
        Guid? incidentId = null,
        IReadOnlyDictionary<string, string>? metadata = null,
        CancellationToken cancellationToken = default);
}
