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
/// Read-model projection for the Approver pending queue. Mirrors the
/// canonical <see cref="FactoryShield.Domain.Entities.Incident"/> core
/// fields plus the pre-joined display strings (factory / department /
/// line / approver) so the UI can render without a per-row N+1 lookup.
/// </summary>
public sealed record IncidentQueueLookupRow(
    Guid Id,
    string Reference,
    IncidentCategory Category,
    Severity Severity,
    IncidentStatus Status,
    SlaStage SlaStage,
    DateTime? SlaDueAtUtc,
    Guid FactoryId,
    string? FactoryName,
    Guid? DepartmentId,
    string? DepartmentName,
    string? LineName,
    string Description,
    DateTime ObservedAtUtc,
    DateTime SubmittedAtUtc,
    Guid? ApproverId,
    string? ApproverDisplayName,
    DateTime? ApproverClaimedAtUtc);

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

    /// <summary>
    /// Cheap ownership probe for detail RBAC (PRD §15.2): does this incident
    /// exist AND is it owned by <paramref name="submitterId"/>?
    /// </summary>
    Task<bool> IsOwnedByAsync(string reference, Guid submitterId, CancellationToken cancellationToken = default);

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
    /// Lists incidents submitted by a specific user (PRD REP-02, REP-04, REP-07).
    /// Used by the Reporter "My Reports" and HomePage "My recent reports" views
    /// so Reporters only ever see their own submissions (server-side RBAC).
    /// </summary>
    Task<IReadOnlyList<Incident>> ListBySubmitterAsync(
        Guid submitterId,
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
    /// Read-model projection used by the Approver pending queue that
    /// pre-joins factory / department / line display strings and the
    /// approver's display name so the Figma queue can render in a single
    /// round-trip. The lookup strings are null-tolerant so an incident
    /// with no claim, no department, or no line still projects cleanly.
    /// </summary>
    Task<IReadOnlyList<IncidentQueueLookupRow>> ListByStatusesWithLookupsAsync(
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

    /// <summary>
    /// Adds an evidence file metadata row (PRD §17 — Evidence). The bytes
    /// themselves live in object storage via <see cref="Storage.IFileStorageService"/>.
    /// </summary>
    Task AddEvidenceFileAsync(EvidenceFile evidenceFile, CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns evidence files linked to an incident ordered by created-at.
    /// </summary>
    Task<IReadOnlyList<EvidenceFile>> ListEvidenceFilesAsync(
        Guid incidentId,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns incidents currently being measured by the SLA engine — i.e.
    /// open incidents with a non-null <c>SlaDueAtUtc</c>. Used by the SLA
    /// monitor worker (PRD §17).
    /// </summary>
    Task<IReadOnlyList<Incident>> ListSlaOpenAsync(CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns the chronological list of comments attached to an incident
    /// (PRD §10.3). Read-side projection: callers filter visibility scopes
    /// at the handler boundary.
    /// </summary>
    Task<IReadOnlyList<IncidentComment>> ListCommentsAsync(
        Guid incidentId,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Appends a comment to an incident's conversation thread. Comments are
    /// append-only (PRD §10.4); there is no public Update / Delete path on
    /// the repository.
    /// </summary>
    Task AddCommentAsync(IncidentComment comment, CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns the disputes attached to an incident, ordered with the
    /// most-recently-updated first so the Dispute tab can show the active
    /// thread at the top (PRD §10.3).
    /// </summary>
    Task<IReadOnlyList<Dispute>> ListDisputesAsync(
        Guid incidentId,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Appends a dispute to an incident. Same append-only audit pattern as
    /// comments — there is no public Update / Delete surface here.
    /// </summary>
    Task AddDisputeAsync(Dispute dispute, CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns a per-approver projection of all decisions (approve /
    /// reject / request-info / reassign) the approver authored, joined
    /// with the incident's current status and the approver + resolver
    /// display names. Used by the /api/v1/approvals/decisions endpoint
    /// powering the Figma "My Decisions" tab.
    /// </summary>
    Task<IReadOnlyList<DecisionHistoryRowRaw>> GetDecisionHistoryAsync(
        Guid approverId,
        int skip,
        int take,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Aggregated Approver-scoped counters (pending / claimed / SLA
    /// breakdown / rates / decision throughput). Used by the
    /// /api/v1/approvals/summary endpoint powering the Figma Home KPI
    /// strip, sidebar tiles, and "My Performance" widget.
    /// </summary>
    Task<ApproverSummaryProjection> GetApproverSummaryAsync(
        Guid approverId,
        CancellationToken cancellationToken = default);

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}

/// <summary>
/// Raw decision-history row projected at the persistence boundary. The
/// handler later translates the <see cref="TimelineEventType"/>
/// into the friendly Figma decision code/label ("Approve" / "Reject" /
/// "Requested Info"). Keeping this DTO close to the wire avoids leaking
/// domain enums into the API surface.
/// </summary>
public sealed record DecisionHistoryRowRaw(
    string Reference,
    TimelineEventType EventType,
    string? HandoffNote,
    string? RejectReason,
    string? Reason,
    Guid? ResolverId,
    string? ResolverName,
    Guid ApproverId,
    string? ApproverName,
    DateTime DecidedAtUtc,
    IncidentStatus CurrentStatus);

/// <summary>
/// Aggregated Approver counters (Figma "Today's Summary", "SLA
/// Breakdown", "My Performance"). All fields are nullable so a fully
/// fresh install returns zeros — never throws.
/// </summary>
public sealed record ApproverSummaryProjection(
    int PendingCount,
    int ClaimedByMeCount,
    int SlaBreachedCount,
    int SlaCriticalCount,
    int SlaWarningCount,
    int SlaHealthyCount,
    int ReviewedToday,
    double AvgReviewTimeMinutes,
    double SlaCompliancePercent,
    int DecisionsThisWeek,
    double ApprovalRate,
    double RejectionRate,
    double ReturnedForInfoRate,
    double EscalationRate,
    double AvgTimeToClaimMinutes,
    DateTime GeneratedAtUtc);
