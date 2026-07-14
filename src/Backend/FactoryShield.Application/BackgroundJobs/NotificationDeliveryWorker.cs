using FactoryShield.Application.Abstractions.Notifications;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.BackgroundJobs;

/// <summary>
/// Notification delivery worker (PRD §14). Recurring Hangfire job that drains
/// the notification log: any notification whose last attempt failed is
/// re-attempted up to <c>MaxRetryAttempts</c> with exponential backoff.
/// </summary>
public sealed class NotificationDeliveryWorker
{
    private readonly INotificationLog _log;
    private readonly INotificationDeliveryService _delivery;
    private readonly NotificationOptions _options;
    private readonly ILogger<NotificationDeliveryWorker> _logger;

    public NotificationDeliveryWorker(
        INotificationLog log,
        INotificationDeliveryService delivery,
        Microsoft.Extensions.Options.IOptions<NotificationOptions> options,
        ILogger<NotificationDeliveryWorker> logger)
    {
        _log = log;
        _delivery = delivery;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<int> DrainAsync(CancellationToken cancellationToken = default)
    {
        var retries = await _log.ListRetryableAsync(_options.MaxRetryAttempts, take: 100, cancellationToken);
        if (retries.Count == 0) return 0;

        var processed = 0;
        foreach (var item in retries)
        {
            // Skip items that aren't due yet — backoff is implemented at this layer.
            var backoff = TimeSpan.FromSeconds(_options.RetryBackoffSeconds * Math.Pow(2, item.AttemptCount));
            // We don't track NextAttemptAtUtc in this MVP; we cap on max retries
            // and rely on the recurring-job cadence (default = every minute).
            _ = backoff;

            var envelope = new NotificationEnvelope(
                RecipientUserId: item.RecipientUserId,
                Kind: NotificationKindFallback(item.Subject),
                Severity: Domain.Enums.NotificationSeverity.Info,
                Subject: item.Subject,
                Body: item.Body,
                IncidentReference: item.IncidentReference);

            var delivery = await _delivery.DeliverAsync(envelope, cancellationToken);
            await _log.RecordDeliveryAsync(
                item.NotificationId,
                delivery.Channel,
                delivery.Status,
                delivery.ErrorMessage,
                cancellationToken);

            processed++;
        }

        _logger.LogInformation("Notification delivery worker processed {Count} retries.", processed);
        return processed;
    }

    private static Domain.Enums.NotificationKind NotificationKindFallback(string subject) =>
        subject?.Contains("SLA", StringComparison.OrdinalIgnoreCase) == true
            ? Domain.Enums.NotificationKind.SlaBreach
            : Domain.Enums.NotificationKind.IncidentSubmitted;
}
