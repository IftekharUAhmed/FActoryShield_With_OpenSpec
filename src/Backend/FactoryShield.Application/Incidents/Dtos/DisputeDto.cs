using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Incidents.Dtos;

/// <summary>
/// Read-model projection for an incident <see cref="Domain.Entities.Dispute"/>
/// (PRD §8.4 GOV-04 disputes). Decoupled from the entity so the
/// author / decider display name can be projected at the handler boundary
/// and the wire shape can evolve without disturbing the domain.
/// </summary>
public sealed record DisputeDto(
    Guid DisputeId,
    Guid IncidentId,
    string Reference,
    Guid RaisedById,
    string? RaisedByDisplayName,
    DisputeTarget Target,
    string Reason,
    DisputeStatus Status,
    string? DecisionNote,
    Guid? DecidedById,
    string? DecidedByDisplayName,
    DateTime? DecidedAtUtc,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc);

/// <summary>
/// Container response for the disputes list endpoint.
/// </summary>
public sealed record IncidentDisputesResult(
    Guid IncidentId,
    string Reference,
    IReadOnlyList<DisputeDto> Disputes);