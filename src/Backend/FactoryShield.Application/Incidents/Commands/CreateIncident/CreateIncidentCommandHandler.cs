using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Incidents.Commands.CreateIncident;

/// <summary>
/// Implements PRD REP-02 — quick incident submission. Creates the canonical
/// aggregate, persists it, and writes the matching timeline event in a single
/// atomic unit so audit cannot diverge from state.
/// </summary>
public sealed class CreateIncidentCommandHandler : IRequestHandler<CreateIncidentCommand, CreateIncidentResult>
{
    private readonly IIncidentRepository _incidentRepository;
    private readonly IIncidentReferenceGenerator _referenceGenerator;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDateTime _clock;
    private readonly ILogger<CreateIncidentCommandHandler> _logger;

    public CreateIncidentCommandHandler(
        IIncidentRepository incidentRepository,
        IIncidentReferenceGenerator referenceGenerator,
        ICurrentUserService currentUserService,
        IDateTime clock,
        ILogger<CreateIncidentCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _referenceGenerator = referenceGenerator;
        _currentUserService = currentUserService;
        _clock = clock;
        _logger = logger;
    }

    public async Task<CreateIncidentResult> Handle(
        CreateIncidentCommand request,
        CancellationToken cancellationToken)
    {
        var submitterId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authenticated user context is required to submit an incident.");

        // Idempotency: if the same key arrives twice, return the prior incident instead of duplicating
        // (PRD REP-04 — offline-safe submission).
        if (!string.IsNullOrWhiteSpace(request.IdempotencyKey))
        {
            var existing = await _incidentRepository.FindByIdempotencyKeyAsync(request.IdempotencyKey, cancellationToken);
            if (existing is not null)
            {
                _logger.LogInformation(
                    "Idempotency hit for key {Key} returning incident {Reference}.",
                    request.IdempotencyKey, existing.Reference);
                return new CreateIncidentResult(existing.Id, existing.Reference, existing.Status, existing.SubmittedAtUtc);
            }
        }

        var reference = await _referenceGenerator.NextAsync(cancellationToken);

        var incident = new Incident(
            reference: reference,
            category: request.Category,
            severity: request.Severity,
            factoryId: request.FactoryId,
            description: request.Description,
            observedAtUtc: request.ObservedAtUtc,
            submitterId: submitterId,
            isConfidential: request.IsConfidential,
            idempotencyKey: request.IdempotencyKey,
            departmentId: request.DepartmentId,
            lineId: request.LineId,
            areaId: request.AreaId,
            machineId: request.MachineId,
            qrCodeId: request.QrCodeId,
            locationText: request.LocationText,
            affectedPersonReference: request.AffectedPersonReference);

        await _incidentRepository.AddAsync(incident, cancellationToken);

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.IncidentCreated,
            actorId: submitterId,
            occurredAtUtc: _clock.UtcNow,
            afterState: $"status:{incident.Status}",
            relatedEntityId: incident.Id,
            summary: $"Incident {incident.Reference} submitted.");

        await _incidentRepository.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Created incident {Reference} (id={Id}, factory={FactoryId}, severity={Severity}).",
            incident.Reference, incident.Id, incident.FactoryId, incident.Severity);

        return new CreateIncidentResult(incident.Id, incident.Reference, incident.Status, incident.SubmittedAtUtc);
    }
}
