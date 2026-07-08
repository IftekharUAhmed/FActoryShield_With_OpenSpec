using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Incidents.Commands.CreateIncident;

/// <summary>
/// Captures the inputs required to create an incident (PRD REP-02).
/// Required fields validate before submit; one incident reference is created,
/// the incident is stored, and a timeline event is recorded atomically
/// (PRD REP-02 acceptance criteria).
/// </summary>
public sealed record CreateIncidentCommand(
    Guid FactoryId,
    IncidentCategory Category,
    Severity Severity,
    DateTime ObservedAtUtc,
    string Description,
    Guid? DepartmentId = null,
    Guid? LineId = null,
    Guid? AreaId = null,
    Guid? MachineId = null,
    Guid? QrCodeId = null,
    string? LocationText = null,
    bool IsConfidential = false,
    string? IdempotencyKey = null,
    string? AffectedPersonReference = null) : IRequest<CreateIncidentResult>;

public sealed record CreateIncidentResult(
    Guid Id,
    string Reference,
    IncidentStatus Status,
    DateTime SubmittedAtUtc);
