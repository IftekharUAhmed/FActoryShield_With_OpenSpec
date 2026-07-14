using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using FactoryShield.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Infrastructure.Notifications;

/// <summary>
/// EF Core-backed implementation of <see cref="INotificationLog"/>. Each call
/// creates an immutable notification record so delivery + retry decisions can
/// be audited end-to-end (PRD §14).
/// </summary>
public sealed class NotificationLog : INotificationLog
{
    private readonly FactoryShieldDbContext _db;
    private readonly ILogger<NotificationLog> _logger;

    public NotificationLog(FactoryShieldDbContext db, ILogger<NotificationLog> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<NotificationEnvelope> CreateAsync(
        NotificationEnvelope envelope,
        CancellationToken cancellationToken = default)
    {
        var entity = new Notification(
            kind: envelope.Kind,
            severity: envelope.Severity,
            recipientUserId: envelope.RecipientUserId,
            subject: envelope.Subject,
            body: envelope.Body,
            incidentId: envelope.IncidentId,
            incidentReference: envelope.IncidentReference,
            capaId: envelope.CapaId);

        await _db.Notifications.AddAsync(entity, cancellationToken);
        await _db.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Created notification {Id} kind={Kind} for recipient {Recipient}.",
            entity.Id, entity.Kind, entity.RecipientUserId);

        return envelope with { };
    }

    public async Task RecordDeliveryAsync(
        Guid notificationId,
        string channel,
        NotificationDeliveryStatus status,
        string? errorMessage = null,
        CancellationToken cancellationToken = default)
    {
        var entity = await _db.Notifications
            .FirstOrDefaultAsync(n => n.Id == notificationId, cancellationToken);

        if (entity is null)
        {
            _logger.LogWarning("Notification {Id} not found when recording delivery.", notificationId);
            return;
        }

        entity.RecordDelivery(channel, status, errorMessage);
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<NotificationRetryItem>> ListRetryableAsync(
        int maxRetries,
        int take = 50,
        CancellationToken cancellationToken = default)
    {
        var rows = await _db.Notifications
            .AsNoTracking()
            .Where(n => n.DeliveryStatus == NotificationDeliveryStatus.Failed
                        && n.AttemptCount < maxRetries)
            .OrderBy(n => n.CreatedAtUtc)
            .Take(take)
            .Select(n => new NotificationRetryItem(
                n.Id,
                n.RecipientUserId,
                n.Subject,
                n.Body,
                n.IncidentReference,
                n.AttemptCount,
                n.LastError))
            .ToListAsync(cancellationToken);

        return rows;
    }
}
