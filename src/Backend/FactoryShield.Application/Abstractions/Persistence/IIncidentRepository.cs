using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Abstractions.Persistence;

/// <summary>
/// Lightweight incident row projected server-side for trend views. Keeps the
/// dashboard and reports endpoints from materializing full aggregates.
/// </summary>
public sealed record IncidentTrendRow(
    Guid Id,
    string Reference,
    string ReferenceDateBucket,
    bool IsConfidential);

/// <summary>
/// Persistence boundary for the Incident aggregate. Implementations live in the
/// Infrastructure layer; Application code consumes only this abstraction so the
/// domain stays free of EF Core concerns.
/// </summary>
public interface IIncidentRepository
{
    Task<Incident?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<Incident?> GetByReferenceAsync(string reference, CancellationToken cancellationToken = default);

    /// <summary>
    /// Loads the incident aggregate without its child collections. Use on
    /// write paths that only mutate state (escalate, resolve, reject) — avoids
    /// materializing TimelineEvents / CorrectiveActions that the caller does
    /// not need.
    /// </summary>
    Task<Incident?> GetByReferenceForUpdateAsync(string reference, CancellationToken cancellationToken = default);

    Task<bool> ReferenceExistsAsync(string reference, CancellationToken cancellationToken = default);

    Task<Incident?> FindByIdempotencyKeyAsync(string idempotencyKey, CancellationToken cancellationToken = default);

    Task AddAsync(Incident incident, CancellationToken cancellationToken = default);

    /// <summary>
    /// Adds an immutable timeline event together with the parent aggregate in one call.
    /// Used by handlers to guarantee PRD §10.4 atomic lifecycle-changing operations.
    /// </summary>
    Task AddTimelineEventAsync(TimelineEvent timelineEvent, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Incident>> ListAsync(
        Guid? factoryId = null,
        IncidentStatus? status = null,
        int skip = 0,
        int take = 50,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Lists incidents matching any of the supplied statuses (OR semantics).
    /// Used by the Approver queue (Submitted/Claimed) and Resolver queue
    /// (Assigned/InInvestigation) — keeps query intent at the repository boundary.
    /// </summary>
    Task<IReadOnlyList<Incident>> ListByStatusesAsync(
        IReadOnlyCollection<IncidentStatus> statuses,
        int skip,
        int take,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns chronological timeline events for an incident in ascending order.
    /// Used by Governance timeline view (PRD GOV-01).
    /// </summary>
    Task<IReadOnlyList<TimelineEvent>> ListTimelineEventsAsync(
        Guid incidentId,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns counts grouped by status for governance counters (PRD GOV-03).
    /// </summary>
    Task<IReadOnlyDictionary<IncidentStatus, int>> CountByStatusAsync(
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns counts grouped by severity for governance counters (PRD GOV-03).
    /// </summary>
    Task<IReadOnlyDictionary<Severity, int>> CountBySeverityAsync(
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns counts grouped by SLA stage for governance counters (PRD GOV-03).
    /// </summary>
    Task<IReadOnlyDictionary<SlaStage, int>> CountBySlaStageAsync(
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns daily counts of incidents that reached a resolved status
    /// (Resolved/Closed) in the window. Used by the dashboard trend.
    /// </summary>
    Task<IReadOnlyDictionary<string, int>> CountResolvedByDayAsync(
        DateTime fromUtc,
        DateTime toUtc,
        Guid? factoryId,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns daily counts of incidents submitted in the window. Server-side
    /// grouped — the dashboard uses this rather than materializing full rows.
    /// </summary>
    Task<IReadOnlyDictionary<string, int>> CountSubmittedByDayAsync(
        DateTime fromUtc,
        DateTime toUtc,
        Guid? factoryId,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns lightweight incident rows bucketed by submission date — used by
    /// the dashboard and report trend views.
    /// </summary>
    Task<IReadOnlyList<IncidentTrendRow>> GetIncidentTrendAsync(
        DateTime fromUtc,
        DateTime toUtc,
        Guid? factoryId,
        bool includeConfidential,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns the latest investigation record for an incident, or null when none exists.
    /// </summary>
    Task<Investigation?> GetInvestigationAsync(Guid incidentId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Adds an investigation to the persistence context. The caller still owns
    /// the SaveChanges call so all writes for a single command commit atomically.
    /// </summary>
    Task AddInvestigationAsync(Investigation investigation, CancellationToken cancellationToken = default);

    /// <summary>
    /// Adds a Corrective and Preventive Action (CAPA) to the persistence context.
    /// Atomic with the surrounding command's SaveChanges call.
    /// </summary>
    Task AddCorrectiveActionAsync(CorrectiveAction correctiveAction, CancellationToken cancellationToken = default);

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
