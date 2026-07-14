using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Admin;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Resolver.Commands.SaveInvestigation;

/// <summary>
/// Persists the investigation record and emits the matching timeline event
/// (<see cref="TimelineEventType.InvestigationSaved"/>) atomically per PRD §10.4.
/// The incident transitions to InInvestigation the first time an investigation
/// is saved; subsequent saves keep the status but update the snapshot.
/// </summary>
public sealed class SaveInvestigationCommandHandler
    : IRequestHandler<SaveInvestigationCommand, SaveInvestigationResult>
{
    private readonly IIncidentRepository _incidentRepository;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDateTime _clock;
    private readonly INotificationBroadcaster _broadcaster;
    private readonly ILogger<SaveInvestigationCommandHandler> _logger;

    public SaveInvestigationCommandHandler(
        IIncidentRepository incidentRepository,
        ICurrentUserService currentUserService,
        IDateTime clock,
        INotificationBroadcaster broadcaster,
        ILogger<SaveInvestigationCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _currentUserService = currentUserService;
        _clock = clock;
        _broadcaster = broadcaster;
        _logger = logger;
    }

    public async Task<SaveInvestigationResult> Handle(
        SaveInvestigationCommand request,
        CancellationToken cancellationToken)
    {
        var resolverId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException(
                "Authenticated resolver context is required to save an investigation.");

        var incident = await _incidentRepository.GetByReferenceAsync(request.Reference, cancellationToken)
            ?? throw new KeyNotFoundException(
                $"Incident {request.Reference} was not found.");

        if (incident.ResolverId is null || incident.ResolverId != resolverId)
        {
            throw new UnauthorizedAccessException(
                $"Incident {request.Reference} is not assigned to the current resolver.");
        }

        if (incident.Status is IncidentStatus.Resolved
            or IncidentStatus.Closed
            or IncidentStatus.Rejected)
        {
            throw new InvalidOperationException(
                $"Incident {request.Reference} is closed for investigation in status {incident.Status}.");
        }

        var existing = await _incidentRepository.GetInvestigationAsync(incident.Id, cancellationToken);
        var beforeState = $"status:{incident.Status};investigation:{(existing is null ? "none" : "saved")}";
        var now = _clock.UtcNow;
        var firstSave = existing is null;

        Investigation investigation = existing ?? new Investigation(incident.Id, resolverId);
        investigation.Update(
            request.StartedAtUtc,
            request.TargetCompletionAtUtc,
            request.Notes,
            request.Findings,
            request.ImmediateAction,
            request.LessonsLearned,
            request.RiskLevel,
            request.RootCause,
            request.ChecklistCompleted);

        if (firstSave)
        {
            await _incidentRepository.AddInvestigationAsync(investigation, cancellationToken);
        }

        // First investigation save transitions the incident into InInvestigation.
        if (firstSave && incident.Status == IncidentStatus.Assigned)
        {
            incident.ChangeStatus(IncidentStatus.InInvestigation);
        }

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.InvestigationSaved,
            actorId: resolverId,
            occurredAtUtc: now,
            beforeState: beforeState,
            afterState: $"status:{incident.Status};investigation:saved",
            relatedEntityId: investigation.Id,
            summary: firstSave
                ? "Investigation started and saved."
                : "Investigation updated.");

        await _incidentRepository.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Resolver {ResolverId} saved investigation for {Reference} (firstSave={FirstSave}).",
            resolverId, request.Reference, firstSave);

        // Real-time push (PRD §14). Approvers and Governance see the
        // InInvestigation flip immediately; only the first save emits to the
        // submitter so the reporter isn't spammed by investigation edits.
        await TryBroadcastInvestigationSavedAsync(
            incident, resolverId, firstSave, cancellationToken);

        return new SaveInvestigationResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            InvestigationId: investigation.Id,
            Status: incident.Status,
            SavedAtUtc: now);
    }

    private async Task TryBroadcastInvestigationSavedAsync(
        Incident incident,
        Guid resolverId,
        bool firstSave,
        CancellationToken cancellationToken)
    {
        try
        {
            var targeted = new List<Guid>(capacity: 2);
            if (firstSave && incident.SubmitterId != Guid.Empty) targeted.Add(incident.SubmitterId);
            if (incident.ApproverId is { } aid && aid != Guid.Empty) targeted.Add(aid);

            var audience = new NotificationAudience(
                UserIds: targeted.Distinct().ToArray(),
                Roles: new[] { RoleNames.GovernanceOrAdmin });

            var title = firstSave
                ? $"Investigation started on {incident.Reference}"
                : $"Investigation updated on {incident.Reference}";
            var body = firstSave
                ? $"Resolver opened an investigation for incident {incident.Reference}."
                : $"Investigation progress was updated for incident {incident.Reference}.";

            await _broadcaster.BroadcastAsync(
                audience,
                NotificationKind.InvestigationSaved,
                NotificationSeverity.Info,
                title,
                body,
                incidentReference: incident.Reference,
                incidentId: incident.Id,
                metadata: new Dictionary<string, string>(StringComparer.Ordinal)
                {
                    ["resolverId"] = resolverId.ToString("N"),
                    ["status"] = incident.Status.ToString(),
                    ["firstSave"] = firstSave ? "true" : "false",
                },
                cancellationToken: cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to push investigation-saved notification for {Reference}.",
                incident.Reference);
        }
    }
}