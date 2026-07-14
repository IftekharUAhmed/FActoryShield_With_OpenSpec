using System.Text.Json;
using FactoryShield.Api.Hubs;
using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Domain.Enums;
using Microsoft.AspNetCore.SignalR;

namespace FactoryShield.Api.Notifications;

/// <summary>
/// SignalR-backed implementation of <see cref="INotificationBroadcaster"/>.
/// Lives in the API assembly because SignalR's <c>IHubContext</c> is an
/// API-layer concern.
///
/// Per <see cref="INotificationBroadcaster"/> contract:
///   * The payload is built from real values passed in by the handler — never
///     from constants, never from hardcoded strings, never from fake ids.
///   * The audience is split into a deterministic per-user set and a
///     per-role set; each target group gets exactly one delivery.
/// </summary>
public sealed class SignalRNotificationBroadcaster : INotificationBroadcaster
{
    private readonly IHubContext<NotificationsHub> _hub;
    private readonly ILogger<SignalRNotificationBroadcaster> _logger;
    private readonly IDateTime _clock;

    public SignalRNotificationBroadcaster(
        IHubContext<NotificationsHub> hub,
        IDateTime clock,
        ILogger<SignalRNotificationBroadcaster> logger)
    {
        _hub = hub;
        _clock = clock;
        _logger = logger;
    }

    public async Task BroadcastAsync(
        NotificationAudience audience,
        NotificationKind kind,
        NotificationSeverity severity,
        string title,
        string body,
        string? incidentReference = null,
        Guid? incidentId = null,
        IReadOnlyDictionary<string, string>? metadata = null,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(audience);
        ArgumentException.ThrowIfNullOrWhiteSpace(title);
        ArgumentException.ThrowIfNullOrWhiteSpace(body);

        var userIds = audience.UserIds ?? Array.Empty<Guid>();
        var roles = audience.Roles ?? Array.Empty<string>();

        if (userIds.Count == 0 && roles.Count == 0)
        {
            _logger.LogDebug(
                "SignalR broadcast skipped — audience is empty (kind={Kind}, ref={Reference}).",
                kind, incidentReference);
            return;
        }

        // Build a single payload envelope per (recipient, kind) so each client
        // gets an independently identifiable row in its bell dropdown.
        var occurredAtUtc = _clock.UtcNow;

        var serializedDeliveries = new List<HubDelivery>(userIds.Count);

        foreach (var userId in userIds)
        {
            var payload = new NotificationPayload(
                Id: Guid.NewGuid().ToString("N"),
                Kind: kind.ToString(),
                Severity: severity.ToString(),
                Title: title,
                Body: body,
                OccurredAtUtc: occurredAtUtc,
                IncidentId: incidentId,
                IncidentReference: incidentReference,
                RecipientUserId: userId,
                Roles: null,
                Metadata: metadata);

            serializedDeliveries.Add(new HubDelivery(
                NotificationsGroups.ForUser(userId), payload));
        }

        foreach (var role in roles)
        {
            var payload = new NotificationPayload(
                Id: Guid.NewGuid().ToString("N"),
                Kind: kind.ToString(),
                Severity: severity.ToString(),
                Title: title,
                Body: body,
                OccurredAtUtc: occurredAtUtc,
                IncidentId: incidentId,
                IncidentReference: incidentReference,
                RecipientUserId: null,
                Roles: new[] { role },
                Metadata: metadata);

            serializedDeliveries.Add(new HubDelivery(
                NotificationsGroups.ForRole(role), payload));
        }

        foreach (var delivery in serializedDeliveries)
        {
            try
            {
                await _hub.Clients
                    .Group(delivery.Group)
                    .SendAsync(
                        NotificationsHub.ClientEventName,
                        delivery.Payload,
                        cancellationToken);
            }
            catch (Exception ex)
            {
                // Per §14 — delivery failures must not roll back the source
                // operation. Log and continue.
                _logger.LogError(
                    ex,
                    "SignalR push failed for group {Group} (kind={Kind}, ref={Reference}).",
                    delivery.Group, kind, incidentReference);
            }
        }
    }

    private readonly record struct HubDelivery(string Group, NotificationPayload Payload);
}