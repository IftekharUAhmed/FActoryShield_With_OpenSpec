using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Admin;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Resolver.Commands.EscalateAssignment;

/// <summary>
/// Escalate an assigned incident (PRD RES-08). Emits the
/// <see cref="TimelineEventType.IncidentEscalated"/> event with the reason so
/// governance can audit why work was escalated. Status is preserved —
/// escalation is a workflow signal that remains visible via the timeline.
/// </summary>
public sealed class EscalateAssignmentCommandHandler
    : IRequestHandler<EscalateAssignmentCommand, EscalateAssignmentResult>
{
    private readonly IIncidentRepository _incidentRepository;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDateTime _clock;
    private readonly INotificationBroadcaster _broadcaster;
    private readonly ILogger<EscalateAssignmentCommandHandler> _logger;

    public EscalateAssignmentCommandHandler(
        IIncidentRepository incidentRepository,
        ICurrentUserService currentUserService,
        IDateTime clock,
        INotificationBroadcaster broadcaster,
        ILogger<EscalateAssignmentCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _currentUserService = currentUserService;
        _clock = clock;
        _broadcaster = broadcaster;
        _logger = logger;
    }

    public async Task<EscalateAssignmentResult> Handle(
        EscalateAssignmentCommand request,
        CancellationToken cancellationToken)
    {
        var resolverId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException(
                "Authenticated resolver context is required to escalate an incident.");

        var incident = await _incidentRepository.GetByReferenceForUpdateAsync(request.Reference, cancellationToken)
            ?? throw new KeyNotFoundException(
                $"Incident {request.Reference} was not found.");

        if (incident.ResolverId is null || incident.ResolverId != resolverId)
        {
            throw new UnauthorizedAccessException(
                $"Incident {request.Reference} is not assigned to the current resolver.");
        }

        if (incident.Status is not (IncidentStatus.Assigned or IncidentStatus.InInvestigation))
        {
            throw new InvalidOperationException(
                $"Incident {request.Reference} cannot be escalated in status {incident.Status}.");
        }

        var now = _clock.UtcNow;
        var reason = request.Reason.Trim();

        // Capture the pre-transition status for the timeline audit row, then
        // atomically promote the incident to `Escalated` so the workflow
        // state surfaces in the dashboard, in the lifecycle stepper, and on
        // the detail header (PRD §9.1 / §8.3 RES-08). Previously this handler
        // emitted only a timeline event and left the status on
        // `Assigned`/`InInvestigation`, which meant the Resolver's own
        // "Resolve Incident" button never disabled, and the Admin/Governance
        // "Escalation Register" KPI tile would always be empty.
        var beforeStatus = incident.Status;
        incident.ChangeStatus(IncidentStatus.Escalated);

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.IncidentEscalated,
            actorId: resolverId,
            occurredAtUtc: now,
            beforeState: $"status:{beforeStatus}",
            afterState: $"status:{IncidentStatus.Escalated};resolver:{resolverId};escalated:true",
            relatedEntityId: incident.Id,
            summary: $"Escalated by resolver. Reason: {reason}");

        await _incidentRepository.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Resolver {ResolverId} escalated incident {Reference}.",
            resolverId, request.Reference);

        // Real-time push (PRD §14 — EscalationCreated is critical and cannot
        // be muted). Governance / Admin must see every escalation; the
        // approver chain gets a per-user ping; the submitter sees the status
        // flip on their report.
        await TryBroadcastEscalationAsync(incident, resolverId, reason, cancellationToken);

        return new EscalateAssignmentResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Status: incident.Status,
            ResolverId: resolverId,
            Reason: reason,
            EscalatedAtUtc: now);
    }

    private async Task TryBroadcastEscalationAsync(
        Incident incident,
        Guid resolverId,
        string reason,
        CancellationToken cancellationToken)
    {
        try
        {
            var targeted = new List<Guid>(capacity: 3);
            if (incident.ApproverId is { } aid && aid != Guid.Empty) targeted.Add(aid);
            if (incident.SubmitterId != Guid.Empty) targeted.Add(incident.SubmitterId);
            targeted.Add(resolverId);

            var audience = new NotificationAudience(
                UserIds: targeted.Distinct().ToArray(),
                Roles: new[] { RoleNames.GovernanceOrAdmin });

            await _broadcaster.BroadcastAsync(
                audience,
                NotificationKind.EscalationCreated,
                NotificationSeverity.Critical,
                $"Incident {incident.Reference} escalated",
                $"Incident {incident.Reference} was escalated. Reason: {reason}",
                incidentReference: incident.Reference,
                incidentId: incident.Id,
                metadata: new Dictionary<string, string>(StringComparer.Ordinal)
                {
                    ["resolverId"] = resolverId.ToString("N"),
                    ["reason"] = reason,
                    ["status"] = incident.Status.ToString(),
                },
                cancellationToken: cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to push escalation notification for {Reference}.",
                incident.Reference);
        }
    }
}