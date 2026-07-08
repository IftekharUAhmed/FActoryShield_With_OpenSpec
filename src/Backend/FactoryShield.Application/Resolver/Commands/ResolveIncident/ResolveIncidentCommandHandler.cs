using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Resolver.Commands.ResolveIncident;

/// <summary>
/// Resolve an incident (PRD RES-07). Emits the
/// <see cref="TimelineEventType.IncidentResolved"/> event. Optional resolution
/// note is captured as the timeline summary so audit can show the rationale.
/// </summary>
public sealed class ResolveIncidentCommandHandler
    : IRequestHandler<ResolveIncidentCommand, ResolveIncidentResult>
{
    private readonly IIncidentRepository _incidentRepository;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDateTime _clock;
    private readonly ILogger<ResolveIncidentCommandHandler> _logger;

    public ResolveIncidentCommandHandler(
        IIncidentRepository incidentRepository,
        ICurrentUserService currentUserService,
        IDateTime clock,
        ILogger<ResolveIncidentCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _currentUserService = currentUserService;
        _clock = clock;
        _logger = logger;
    }

    public async Task<ResolveIncidentResult> Handle(
        ResolveIncidentCommand request,
        CancellationToken cancellationToken)
    {
        var resolverId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException(
                "Authenticated resolver context is required to resolve an incident.");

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
                $"Incident {request.Reference} cannot be resolved in status {incident.Status}.");
        }

        // PRD RES-07 prerequisite — investigation must exist before resolution.
        var investigation = await _incidentRepository.GetInvestigationAsync(incident.Id, cancellationToken);
        if (investigation is null)
        {
            throw new InvalidOperationException(
                $"Investigation must be saved before incident {request.Reference} can be resolved.");
        }

        var beforeState = $"status:{incident.Status}";
        var now = _clock.UtcNow;

        incident.ChangeStatus(IncidentStatus.Resolved);

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.IncidentResolved,
            actorId: resolverId,
            occurredAtUtc: now,
            beforeState: beforeState,
            afterState: $"status:{IncidentStatus.Resolved};resolver:{resolverId}",
            relatedEntityId: incident.Id,
            summary: string.IsNullOrWhiteSpace(request.ResolutionNote)
                ? "Incident resolved."
                : $"Incident resolved. Note: {request.ResolutionNote.Trim()}");

        await _incidentRepository.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Resolver {ResolverId} resolved incident {Reference}.",
            resolverId, request.Reference);

        return new ResolveIncidentResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Status: incident.Status,
            ResolverId: resolverId,
            ResolvedAtUtc: now);
    }
}