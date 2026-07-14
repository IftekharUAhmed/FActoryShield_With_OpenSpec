using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.BackgroundJobs;

/// <summary>
/// SLA monitor worker (PRD §17). Scans open incidents and:
///   * Transitions SLA stage into Warning / Critical / Breached based on time remaining.
///   * Emits a single SlaWarning notification per breach transition.
///   * Triggers an auto-escalation when an incident sits in <see cref="SlaStage.Breached"/>
///     past the configured grace window.
/// Called from a Hangfire recurring job registered at startup.
/// </summary>
public sealed class SlaMonitorWorker
{
    private readonly IIncidentRepository _incidents;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ISlaEscalationNotifier _notifier;
    private readonly SlaOptions _options;
    private readonly ILogger<SlaMonitorWorker> _logger;

    public SlaMonitorWorker(
        IIncidentRepository incidents,
        IUnitOfWork unitOfWork,
        ISlaEscalationNotifier notifier,
        Microsoft.Extensions.Options.IOptions<SlaOptions> options,
        ILogger<SlaMonitorWorker> logger)
    {
        _incidents = incidents;
        _unitOfWork = unitOfWork;
        _notifier = notifier;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<int> SweepAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var warnings = 0;
        var breaches = 0;
        var escalations = 0;

        var open = await _incidents.ListSlaOpenAsync(cancellationToken);

        foreach (var incident in open)
        {
            if (incident.SlaDueAtUtc is not { } dueAt) continue;
            if (incident.SlaStage is SlaStage.Paused or SlaStage.Exempt) continue;

            var newStage = ComputeStage(now, dueAt);
            if (newStage == incident.SlaStage) continue;

            var previous = incident.SlaStage;
            incident.UpdateSla(newStage, dueAt);

            // Emit a single timeline event per stage transition (PRD §10.4).
            await _unitOfWork.AddTimelineEventAsync(new TimelineEvent(
                incidentId: incident.Id,
                eventType: TimelineEventType.ConfigChanged, // PRD §9.3 will gain a SlaStageChanged event in a later release.
                actorId: null,
                occurredAtUtc: now,
                beforeState: $"sla:{previous}",
                afterState: $"sla:{newStage}",
                summary: $"SLA stage {previous} → {newStage} (due {dueAt:o})."),
                cancellationToken);

            if (newStage == SlaStage.Warning) warnings++;
            if (newStage == SlaStage.Breached) breaches++;

            await _notifier.SlaStageChangedAsync(incident, previous, newStage, cancellationToken);

            if (newStage == SlaStage.Breached &&
                (now - dueAt) > _options.EscalationGraceWindow)
            {
                await _notifier.AutoEscalateAsync(incident, cancellationToken);
                escalations++;
            }
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "SLA sweep complete. warnings={Warnings}, breaches={Breaches}, escalations={Escalations}.",
            warnings, breaches, escalations);

        return warnings + breaches + escalations;
    }

    private static SlaStage ComputeStage(DateTime now, DateTime dueAt)
    {
        var remaining = dueAt - now;

        if (remaining <= TimeSpan.Zero)
            return SlaStage.Breached;
        if (remaining <= TimeSpan.FromMinutes(15))
            return SlaStage.Critical;
        if (remaining <= TimeSpan.FromHours(2))
            return SlaStage.Warning;
        return SlaStage.Healthy;
    }
}

public sealed class SlaOptions
{
    /// <summary>
    /// Time after the SLA due date that an auto-escalation is raised. PRD §17
    /// expects this to be factory-configurable; the default of 30 minutes
    /// matches the lowest-severity SLA grace window.
    /// </summary>
    public TimeSpan EscalationGraceWindow { get; set; } = TimeSpan.FromMinutes(30);

    /// <summary>
    /// Cron-style schedule that the Hangfire recurring job uses. Default: every minute.
    /// </summary>
    public string CronSchedule { get; set; } = "* * * * *";
}
