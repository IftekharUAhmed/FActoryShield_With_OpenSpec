using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Governance.Dtos;

/// <summary>
/// Read-model DTO for the per-incident audit timeline (PRD GOV-01).
/// Captures chronological event type, actor, before/after state, and related entity.
/// </summary>
public sealed record TimelineEntry(
    Guid Id,
    Guid IncidentId,
    string Reference,
    TimelineEventType EventType,
    Guid? ActorId,
    DateTime OccurredAtUtc,
    string? BeforeState,
    string? AfterState,
    Guid? RelatedEntityId,
    string? Summary);