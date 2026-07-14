using FactoryShield.Api.Hubs;
using FactoryShield.Application.Abstractions.Notifications;
using Microsoft.AspNetCore.SignalR;

namespace FactoryShield.Api.Notifications;

/// <summary>
/// Default InApp delivery implementation — pushes to the SignalR
/// <see cref="NotificationsHub"/>. Lives in the API assembly because the Hub
/// type belongs to the API layer; the Application boundary is the
/// <see cref="INotificationDeliveryService"/> interface this implements.
/// </summary>
public sealed class InAppNotificationDeliveryService : INotificationDeliveryService
{
    private readonly IHubContext<NotificationsHub> _hub;
    private readonly ILogger<InAppNotificationDeliveryService> _logger;

    public InAppNotificationDeliveryService(
        IHubContext<NotificationsHub> hub,
        ILogger<InAppNotificationDeliveryService> logger)
    {
        _hub = hub;
        _logger = logger;
    }

    public async Task<NotificationDeliveryReceipt> DeliverAsync(
        NotificationEnvelope envelope,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(envelope);

        try
        {
            var group = $"user:{envelope.RecipientUserId:N}";

            await _hub.Clients.Group(group).SendAsync(
                "notification",
                new
                {
                    kind = envelope.Kind.ToString(),
                    severity = envelope.Severity.ToString(),
                    subject = envelope.Subject,
                    body = envelope.Body,
                    incidentReference = envelope.IncidentReference,
                    incidentId = envelope.IncidentId,
                    capaId = envelope.CapaId
                },
                cancellationToken);

            return new NotificationDeliveryReceipt(
                NotificationId: Guid.Empty,
                Channel: "InApp",
                Status: Domain.Enums.NotificationDeliveryStatus.Delivered);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "InApp delivery failed for notification (recipient={Recipient}, kind={Kind}).",
                envelope.RecipientUserId, envelope.Kind);
            return new NotificationDeliveryReceipt(
                NotificationId: Guid.Empty,
                Channel: "InApp",
                Status: Domain.Enums.NotificationDeliveryStatus.Failed,
                ErrorMessage: ex.Message);
        }
    }
}
