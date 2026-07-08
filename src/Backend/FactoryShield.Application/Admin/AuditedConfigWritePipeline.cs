using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Domain.Entities;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Admin;

/// <summary>
/// Shared pipeline for Admin configuration writes (PRD §10.3 / GOV-09).
/// Resolves the actor, enforces dual-control (actor != co-signer), runs the
/// supplied mutation against an already-loaded tracked entity, persists the
/// <see cref="ConfigAuditLog"/> row atomically, and returns the audit id.
///
/// Centralizing the shape prevents handlers from drifting in how they write
/// audit rows and guarantees the dual-control invariant is never skipped.
/// </summary>
public static class AuditedConfigWritePipeline
{
    public static async Task<Guid> ExecuteAsync(
        IAdminRepository repository,
        ICurrentUserService currentUser,
        IDateTime clock,
        ILogger logger,
        string entityType,
        Guid entityId,
        string action,
        Guid coSignerId,
        object? beforeSnapshot,
        object? afterSnapshot,
        string summary,
        string logMessage,
        CancellationToken cancellationToken)
    {
        var actorId = currentUser.UserId
            ?? throw new UnauthorizedAccessException("Authenticated admin required.");

        DualControlValidator.EnsureValid(actorId, coSignerId);

        var audit = new ConfigAuditLog(
            entityType: entityType,
            entityId: entityId,
            action: action,
            actorId: actorId,
            coSignerId: coSignerId,
            occurredAtUtc: clock.UtcNow,
            beforeValue: AuditSnapshotWriter.Serialize(beforeSnapshot),
            afterValue: AuditSnapshotWriter.Serialize(afterSnapshot),
            summary: summary);

        await repository.AddConfigAuditLogAsync(audit, cancellationToken);
        await repository.SaveChangesAsync(cancellationToken);

        logger.LogInformation("{LogMessage} actor={ActorId} coSigner={CoSignerId} entity={EntityType}:{EntityId}",
            logMessage, actorId, coSignerId, entityType, entityId);

        return audit.Id;
    }
}