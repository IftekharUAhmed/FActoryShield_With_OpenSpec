using FactoryShield.Domain.Enums;

namespace FactoryShield.Domain.Entities;

/// <summary>
/// Append-only lifecycle audit record. Once written it must never be mutated
/// or deleted by application roles per PRD Section 10.4 / 15.4.
/// </summary>
public sealed class TimelineEvent
{
    public Guid Id { get; private init; }

    public Guid IncidentId { get; private init; }
    public Incident Incident { get; private set; } = default!;

    public TimelineEventType EventType { get; private init; }

    /// <summary>
    /// Actor responsible for the event. Null for system-generated events.
    /// </summary>
    public Guid? ActorId { get; private init; }
    public AppUser? Actor { get; private set; }

    public DateTime OccurredAtUtc { get; private init; }

    /// <summary>
    /// Snapshot of relevant state before the event occurred.
    /// </summary>
    public string? BeforeState { get; private init; }

    /// <summary>
    /// Snapshot of relevant state after the event occurred.
    /// </summary>
    public string? AfterState { get; private init; }

    /// <summary>
    /// Optional related entity reference (e.g. CAPA id, Assignment id).
    /// </summary>
    public Guid? RelatedEntityId { get; private init; }

    /// <summary>
    /// Optional human-readable summary or rationale.
    /// </summary>
    public string? Summary { get; private init; }

    /// <summary>
    /// Source IP / device metadata captured for compliance (PRD Section 15.4).
    /// Stored as opaque text to avoid leaking persistence schema into the domain.
    /// </summary>
    public string? SourceMetadata { get; private init; }

    private TimelineEvent() { }

    public TimelineEvent(
        Guid incidentId,
        TimelineEventType eventType,
        Guid? actorId,
        DateTime? occurredAtUtc = null,
        string? beforeState = null,
        string? afterState = null,
        Guid? relatedEntityId = null,
        string? summary = null,
        string? sourceMetadata = null)
    {
        if (incidentId == Guid.Empty)
            throw new ArgumentException("IncidentId is required.", nameof(incidentId));

        Id = Guid.NewGuid();
        IncidentId = incidentId;
        EventType = eventType;
        ActorId = actorId;
        OccurredAtUtc = occurredAtUtc ?? DateTime.UtcNow;
        BeforeState = beforeState;
        AfterState = afterState;
        RelatedEntityId = relatedEntityId;
        Summary = string.IsNullOrWhiteSpace(summary) ? null : summary.Trim();
        SourceMetadata = sourceMetadata;
    }
}
