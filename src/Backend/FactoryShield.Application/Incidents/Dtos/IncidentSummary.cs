using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Incidents.Dtos;

/// <summary>
/// Read-model DTO for incident list/detail responses (PRD §11 — list APIs).
/// </summary>
public sealed record IncidentSummary(
    Guid Id,
    string Reference,
    IncidentCategory Category,
    Severity Severity,
    IncidentStatus Status,
    Guid FactoryId,
    string Description,
    DateTime ObservedAtUtc,
    DateTime SubmittedAtUtc,
    bool IsConfidential);
