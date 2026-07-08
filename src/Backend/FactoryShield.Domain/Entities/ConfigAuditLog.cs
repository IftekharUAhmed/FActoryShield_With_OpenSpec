namespace FactoryShield.Domain.Entities;

/// <summary>
/// Append-only configuration change audit (PRD §10.3 config_audit_log,
/// §10.4 / §15.4). Records actor, timestamp, before/after values, related
/// entity, and co-signer (dual-control) where applicable.
/// </summary>
public sealed class ConfigAuditLog
{
    public Guid Id { get; private init; }

    /// <summary>Configuration entity affected (e.g. "factory", "line", "role").</summary>
    public string EntityType { get; private init; } = default!;

    /// <summary>Id of the affected entity within EntityType.</summary>
    public Guid EntityId { get; private init; }

    /// <summary>Action (e.g. "create", "update", "delete", "assign_role").</summary>
    public string Action { get; private init; } = default!;

    /// <summary>Actor who initiated the change.</summary>
    public Guid ActorId { get; private init; }
    public AppUser? Actor { get; private set; }

    /// <summary>Co-signer for dual-control validation (PRD §15.4 audit context).</summary>
    public Guid? CoSignerId { get; private init; }
    public AppUser? CoSigner { get; private set; }

    public DateTime OccurredAtUtc { get; private init; }

    /// <summary>Previous value snapshot as JSON.</summary>
    public string? BeforeValue { get; private init; }

    /// <summary>New value snapshot as JSON.</summary>
    public string? AfterValue { get; private init; }

    public string? Summary { get; private init; }
    public string? SourceMetadata { get; private init; }

    private ConfigAuditLog() { }

    public ConfigAuditLog(
        string entityType,
        Guid entityId,
        string action,
        Guid actorId,
        Guid? coSignerId,
        DateTime occurredAtUtc,
        string? beforeValue = null,
        string? afterValue = null,
        string? summary = null,
        string? sourceMetadata = null)
    {
        if (string.IsNullOrWhiteSpace(entityType))
            throw new ArgumentException("EntityType is required.", nameof(entityType));
        if (string.IsNullOrWhiteSpace(action))
            throw new ArgumentException("Action is required.", nameof(action));
        if (actorId == Guid.Empty)
            throw new ArgumentException("ActorId is required.", nameof(actorId));
        if (coSignerId.HasValue && coSignerId.Value == actorId)
            throw new ArgumentException(
                "Dual-control violation: co-signer must be a different person than the actor.",
                nameof(coSignerId));

        Id = Guid.NewGuid();
        EntityType = entityType.Trim().ToLowerInvariant();
        EntityId = entityId;
        Action = action.Trim().ToLowerInvariant();
        ActorId = actorId;
        CoSignerId = coSignerId;
        OccurredAtUtc = occurredAtUtc;
        BeforeValue = beforeValue;
        AfterValue = afterValue;
        Summary = string.IsNullOrWhiteSpace(summary) ? null : summary.Trim();
        SourceMetadata = sourceMetadata;
    }
}