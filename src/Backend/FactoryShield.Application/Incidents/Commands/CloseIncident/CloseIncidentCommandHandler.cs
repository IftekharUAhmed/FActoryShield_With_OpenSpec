using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Admin;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Incidents.Commands.CloseIncident;

/// <summary>
/// Closes an incident (PRD §7, §9.1). Enforces the lifecycle guard that an
/// incident must be in <see cref="IncidentStatus.Resolved"/> to be closed,
/// then atomically transitions to <see cref="IncidentStatus.Closed"/> and
/// emits the matching <see cref="TimelineEventType.IncidentClosed"/> event
/// so audit cannot diverge from state (PRD §10.4 / §15.4).
/// </summary>
public sealed class CloseIncidentCommandHandler
    : IRequestHandler<CloseIncidentCommand, CloseIncidentResult>
{
    private readonly IIncidentRepository _incidentRepository;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDateTime _clock;
    private readonly INotificationBroadcaster _broadcaster;
    private readonly ILogger<CloseIncidentCommandHandler> _logger;

    public CloseIncidentCommandHandler(
        IIncidentRepository incidentRepository,
        ICurrentUserService currentUserService,
        IDateTime clock,
        INotificationBroadcaster broadcaster,
        ILogger<CloseIncidentCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _currentUserService = currentUserService;
        _clock = clock;
        _broadcaster = broadcaster;
        _logger = logger;
    }

    public async Task<CloseIncidentResult> Handle(
        CloseIncidentCommand request,
        CancellationToken cancellationToken)
    {
        var actorId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException(
                "Authenticated Governance/Operations context is required to close an incident.");

        var incident = await _incidentRepository.GetByReferenceAsync(request.Reference, cancellationToken)
            ?? throw new KeyNotFoundException(
                $"Incident {request.Reference} was not found.");

        if (incident.Status is not IncidentStatus.Resolved)
        {
            throw new InvalidOperationException(
                $"Incident {request.Reference} can only be closed from Resolved status (current: {incident.Status}).");
        }

        var beforeState = $"status:{incident.Status}";
        var now = _clock.UtcNow;

        incident.ChangeStatus(IncidentStatus.Closed);

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.IncidentClosed,
            actorId: actorId,
            occurredAtUtc: now,
            beforeState: beforeState,
            afterState: $"status:{IncidentStatus.Closed};actor:{actorId}",
            relatedEntityId: incident.Id,
            summary: string.IsNullOrWhiteSpace(request.ClosureNote)
                ? $"Incident {incident.Reference} closed."
                : $"Incident {incident.Reference} closed. Note: {request.ClosureNote.Trim()}");

        await _incidentRepository.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Actor {ActorId} closed incident {Reference}.",
            actorId, request.Reference);

        // Real-time push (PRD §14). Closure is a final lifecycle event —
        // the submitter, original approver, and governance feed all light up
        // immediately so reporting funnel + SLA dashboards refresh.
        await TryBroadcastClosedAsync(incident, actorId, request.ClosureNote, cancellationToken);

        return new CloseIncidentResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Status: incident.Status,
            ClosedAtUtc: now);
    }

    private async Task TryBroadcastClosedAsync(
        Incident incident,
        Guid actorId,
        string? closureNote,
        CancellationToken cancellationToken)
    {
        try
        {
            var targeted = new List<Guid>(capacity: 3);
            if (incident.SubmitterId != Guid.Empty) targeted.Add(incident.SubmitterId);
            if (incident.ApproverId is { } aid && aid != Guid.Empty) targeted.Add(aid);
            if (incident.ResolverId is { } rid && rid != Guid.Empty) targeted.Add(rid);

            var audience = new NotificationAudience(
                UserIds: targeted.Distinct().ToArray(),
                Roles: new[] { RoleNames.GovernanceOrAdmin });

            var title = $"Incident {incident.Reference} closed";
            var body = string.IsNullOrWhiteSpace(closureNote)
                ? $"Incident {incident.Reference} has been closed."
                : $"Incident {incident.Reference} closed. Note: {closureNote.Trim()}";

            await _broadcaster.BroadcastAsync(
                audience,
                NotificationKind.IncidentClosed,
                NotificationSeverity.Important,
                title,
                body,
                incidentReference: incident.Reference,
                incidentId: incident.Id,
                metadata: new Dictionary<string, string>(StringComparer.Ordinal)
                {
                    ["actorId"] = actorId.ToString("N"),
                    ["status"] = incident.Status.ToString(),
                },
                cancellationToken: cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to push incident-closed notification for {Reference}.",
                incident.Reference);
        }
    }
}
