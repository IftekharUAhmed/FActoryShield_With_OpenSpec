using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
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
    private readonly ILogger<EscalateAssignmentCommandHandler> _logger;

    public EscalateAssignmentCommandHandler(
        IIncidentRepository incidentRepository,
        ICurrentUserService currentUserService,
        IDateTime clock,
        ILogger<EscalateAssignmentCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _currentUserService = currentUserService;
        _clock = clock;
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

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.IncidentEscalated,
            actorId: resolverId,
            occurredAtUtc: now,
            beforeState: $"status:{incident.Status}",
            afterState: $"status:{incident.Status};resolver:{resolverId};escalated:true",
            relatedEntityId: incident.Id,
            summary: $"Escalated by resolver. Reason: {reason}");

        await _incidentRepository.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Resolver {ResolverId} escalated incident {Reference}.",
            resolverId, request.Reference);

        return new EscalateAssignmentResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Status: incident.Status,
            ResolverId: resolverId,
            Reason: reason,
            EscalatedAtUtc: now);
    }
}