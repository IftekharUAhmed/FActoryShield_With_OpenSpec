using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Resolver.Commands.CreateCorrectiveAction;

/// <summary>
/// Creates a CAPA (PRD RES-05) and emits the timeline event atomically.
/// The incident must currently be assigned to the calling Resolver.
/// </summary>
public sealed class CreateCorrectiveActionCommandHandler
    : IRequestHandler<CreateCorrectiveActionCommand, CreateCorrectiveActionResult>
{
    private readonly IIncidentRepository _incidentRepository;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDateTime _clock;
    private readonly ILogger<CreateCorrectiveActionCommandHandler> _logger;

    public CreateCorrectiveActionCommandHandler(
        IIncidentRepository incidentRepository,
        ICurrentUserService currentUserService,
        IDateTime clock,
        ILogger<CreateCorrectiveActionCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _currentUserService = currentUserService;
        _clock = clock;
        _logger = logger;
    }

    public async Task<CreateCorrectiveActionResult> Handle(
        CreateCorrectiveActionCommand request,
        CancellationToken cancellationToken)
    {
        var resolverId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException(
                "Authenticated resolver context is required to create a CAPA.");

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
                $"Incident {request.Reference} cannot accept CAPAs in status {incident.Status}.");
        }

        var beforeState = $"capaCount:{incident.CorrectiveActions.Count}";
        var now = _clock.UtcNow;

        var capa = new CorrectiveAction(
            incidentId: incident.Id,
            title: request.Title,
            ownerId: request.OwnerId,
            priority: request.Priority,
            description: request.Description,
            dueAtUtc: request.DueAtUtc,
            verificationMethod: request.VerificationMethod,
            estimatedCost: request.EstimatedCost);

        await _incidentRepository.AddCorrectiveActionAsync(capa, cancellationToken);

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.CorrectiveActionCreated,
            actorId: resolverId,
            occurredAtUtc: now,
            beforeState: beforeState,
            afterState: $"capaCount:{incident.CorrectiveActions.Count + 1}",
            relatedEntityId: capa.Id,
            summary: $"CAPA created: {capa.Title}");

        await _incidentRepository.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Resolver {ResolverId} created CAPA {CapaId} for {Reference}.",
            resolverId, capa.Id, request.Reference);

        return new CreateCorrectiveActionResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            CorrectiveActionId: capa.Id,
            Status: capa.Status,
            CreatedAtUtc: capa.CreatedAtUtc);
    }
}