using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.BackgroundJobs;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;

namespace FactoryShield.Infrastructure.Notifications;

/// <summary>
/// SLA-aware notification trigger (PRD §14). Maps SLA stage transitions and
/// auto-escalations onto the notification trigger matrix and creates the
/// corresponding delivery log rows so the Hangfire retry worker can act.
/// </summary>
public sealed class SlaEscalationNotifier : ISlaEscalationNotifier
{
    private readonly INotificationLog _log;

    public SlaEscalationNotifier(INotificationLog log) => _log = log;

    public async Task SlaStageChangedAsync(
        Incident incident,
        SlaStage previous,
        SlaStage next,
        CancellationToken cancellationToken = default)
    {
        var kind = next switch
        {
            SlaStage.Warning => NotificationKind.SlaWarning,
            SlaStage.Breached => NotificationKind.SlaBreach,
            _ => (NotificationKind?)null
        };
        if (kind is null) return;

        var severity = next == SlaStage.Breached
            ? NotificationSeverity.Critical
            : NotificationSeverity.Important;

        var recipients = ResolveRecipients(incident);
        foreach (var recipient in recipients)
        {
            var envelope = new NotificationEnvelope(
                RecipientUserId: recipient,
                Kind: kind.Value,
                Severity: severity,
                Subject: $"[{kind}] Incident {incident.Reference} SLA {next}",
                Body: $"Incident {incident.Reference} transitioned from {previous} to {next}.",
                IncidentReference: incident.Reference,
                IncidentId: incident.Id);

            await _log.CreateAsync(envelope, cancellationToken);
        }
    }

    public async Task AutoEscalateAsync(Incident incident, CancellationToken cancellationToken = default)
    {
        var recipients = ResolveRecipients(incident);
        foreach (var recipient in recipients)
        {
            var envelope = new NotificationEnvelope(
                RecipientUserId: recipient,
                Kind: NotificationKind.EscalationCreated,
                Severity: NotificationSeverity.Critical,
                Subject: $"[Auto-Escalation] {incident.Reference}",
                Body: $"Incident {incident.Reference} exceeded its SLA grace window and was auto-escalated.",
                IncidentReference: incident.Reference,
                IncidentId: incident.Id);

            await _log.CreateAsync(envelope, cancellationToken);
        }
    }

    private static IEnumerable<Guid> ResolveRecipients(Incident incident)
    {
        // The MVP version alerts both the approver and resolver when known;
        // production extends this with a per-factory escalation policy.
        var approverId = incident.ApproverId;
        if (approverId is { } approver && approver != Guid.Empty)
            yield return approver;
        var resolverId = incident.ResolverId;
        if (resolverId is { } resolver && resolver != Guid.Empty && resolver != approverId)
            yield return resolver;
    }
}
