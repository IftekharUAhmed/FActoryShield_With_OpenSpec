using FactoryShield.Domain.Enums;

namespace FactoryShield.Domain.Entities;

/// <summary>
/// Incident aggregate root. Encapsulates the canonical incident record and the
/// primary lifecycle invariants (status transitions, SLA, ownership).
/// All mutations that affect workflow state should be expressed as intent methods
/// on this aggregate so that invariants remain in the domain layer.
/// </summary>
public sealed class Incident
{
    public Guid Id { get; private init; }

    /// <summary>
    /// Human-readable, immutable business reference (e.g. "FS-2026-000123").
    /// Assigned once at submission and never reused.
    /// </summary>
    public string Reference { get; private init; } = default!;

    public IncidentCategory Category { get; private set; }
    public Severity Severity { get; private set; }
    public IncidentStatus Status { get; private set; }

    /// <summary>
    /// Factories hierarchy context for routing and analytics.
    /// </summary>
    public Guid FactoryId { get; private init; }
    public Guid? DepartmentId { get; private set; }
    public Guid? LineId { get; private set; }
    public Guid? AreaId { get; private set; }
    public Guid? MachineId { get; private set; }

    /// <summary>
    /// Optional QR code that prefilled this report (PRD REP-06).
    /// </summary>
    public Guid? QrCodeId { get; private set; }

    public string Description { get; private init; } = default!;
    public string? LocationText { get; private set; }

    public DateTime ObservedAtUtc { get; private set; }
    public DateTime SubmittedAtUtc { get; private init; }
    public DateTime? UpdatedAtUtc { get; private set; }

    /// <summary>
    /// Stable submitter identifier (PRD REP). For anonymous/confidential reports
    /// this still records the subject but visibility is gated per PRD Section 15.3.
    /// </summary>
    public Guid SubmitterId { get; private init; }
    public AppUser Submitter { get; private set; } = default!;

    /// <summary>
    /// Person reported on behalf of (PRD REP-08). Null when self-reported.
    /// </summary>
    public string? AffectedPersonReference { get; private set; }

    /// <summary>
    /// Set true when the reporter requested confidentiality/anonymity.
    /// Standard users cannot read <see cref="SubmitterId"/> for confidential reports.
    /// </summary>
    public bool IsConfidential { get; private init; }

    /// <summary>
    /// Idempotency key used to guarantee offline-submission uniqueness (PRD REP-04).
    /// </summary>
    public string? IdempotencyKey { get; private init; }

    /// <summary>
    /// Optimistic concurrency token — incremented on every state mutation.
    /// </summary>
    public uint ConcurrencyToken { get; private set; }

    // --- Current ownership / SLA ---

    public Guid? ApproverId { get; private set; }
    public AppUser? Approver { get; private set; }

    public Guid? ResolverId { get; private set; }
    public AppUser? Resolver { get; private set; }

    public SlaStage SlaStage { get; private set; } = SlaStage.Healthy;
    public DateTime? SlaDueAtUtc { get; private set; }

    // --- Aggregated children ---

    private readonly List<TimelineEvent> _timelineEvents = new();
    public IReadOnlyCollection<TimelineEvent> TimelineEvents => _timelineEvents.AsReadOnly();

    private readonly List<CorrectiveAction> _correctiveActions = new();
    public IReadOnlyCollection<CorrectiveAction> CorrectiveActions => _correctiveActions.AsReadOnly();

    private readonly List<EvidenceFile> _evidenceFiles = new();
    public IReadOnlyCollection<EvidenceFile> EvidenceFiles => _evidenceFiles.AsReadOnly();

    // Comments and Disputes are aggregate-scoped children surfaced for
    // navigation; the read-side queries still execute against the
    // dedicated CommentRepository / DisputeRepository so a navigation
    // include can never accidentally swap in stale, unmaterialised data.
    private readonly List<IncidentComment> _comments = new();
    public IReadOnlyCollection<IncidentComment> Comments => _comments.AsReadOnly();

    private readonly List<Dispute> _disputes = new();
    public IReadOnlyCollection<Dispute> Disputes => _disputes.AsReadOnly();

    private Incident() { }

    public Incident(
        string reference,
        IncidentCategory category,
        Severity severity,
        Guid factoryId,
        string description,
        DateTime observedAtUtc,
        Guid submitterId,
        bool isConfidential = false,
        string? idempotencyKey = null,
        Guid? departmentId = null,
        Guid? lineId = null,
        Guid? areaId = null,
        Guid? machineId = null,
        Guid? qrCodeId = null,
        string? locationText = null,
        string? affectedPersonReference = null)
    {
        if (string.IsNullOrWhiteSpace(reference))
            throw new ArgumentException("Reference is required.", nameof(reference));
        if (string.IsNullOrWhiteSpace(description))
            throw new ArgumentException("Description is required.", nameof(description));
        if (submitterId == Guid.Empty)
            throw new ArgumentException("SubmitterId is required.", nameof(submitterId));
        if (factoryId == Guid.Empty)
            throw new ArgumentException("FactoryId is required.", nameof(factoryId));

        Id = Guid.NewGuid();
        Reference = reference.Trim().ToUpperInvariant();
        Category = category;
        Severity = severity;
        Status = IncidentStatus.Submitted;
        FactoryId = factoryId;
        DepartmentId = departmentId;
        LineId = lineId;
        AreaId = areaId;
        MachineId = machineId;
        QrCodeId = qrCodeId;
        Description = description.Trim();
        LocationText = string.IsNullOrWhiteSpace(locationText) ? null : locationText.Trim();
        ObservedAtUtc = observedAtUtc;
        SubmittedAtUtc = DateTime.UtcNow;
        UpdatedAtUtc = SubmittedAtUtc;
        SubmitterId = submitterId;
        IsConfidential = isConfidential;
        IdempotencyKey = idempotencyKey;
        AffectedPersonReference = string.IsNullOrWhiteSpace(affectedPersonReference)
            ? null
            : affectedPersonReference.Trim();
    }

    // --- Lifecycle intent methods (DDD behavior) ---

    public void ChangeStatus(IncidentStatus newStatus)
    {
        if (Status == newStatus) return;

        Status = newStatus;
        Touch();
    }

    public void Reclassify(IncidentCategory category, Severity severity)
    {
        Category = category;
        Severity = severity;
        Touch();
    }

    public void ClaimByApprover(Guid approverId, DateTime? slaDueAtUtc = null)
    {
        if (approverId == Guid.Empty)
            throw new ArgumentException("ApproverId is required.", nameof(approverId));
        if (ApproverId is not null && ApproverId != approverId)
            throw new InvalidOperationException("Incident is already claimed by another approver.");

        ApproverId = approverId;
        ChangeStatus(IncidentStatus.Claimed);
        SlaDueAtUtc = slaDueAtUtc;
    }

    /// <summary>
    /// Releases a claim by the current owning approver. Only the claiming
    /// approver can release; releases from another approver are rejected
    /// with InvalidOperationException so the controller can map to 403 /
    /// 409. Once released the incident goes back to <c>Submitted</c> and
    /// the SLA due time is preserved so the next claimer inherits the
    /// existing deadline (PRD §APR-03 release path).
    /// </summary>
    public void ReleaseByApprover(Guid approverId)
    {
        if (approverId == Guid.Empty)
            throw new ArgumentException("ApproverId is required.", nameof(approverId));
        if (ApproverId is null)
            throw new InvalidOperationException("Incident is not currently claimed.");
        if (ApproverId != approverId)
            throw new InvalidOperationException(
                "Only the claiming approver can release this incident.");

        ApproverId = null;
        ChangeStatus(IncidentStatus.Submitted);
    }

    public void AssignResolver(Guid resolverId, DateTime? slaDueAtUtc = null)
    {
        if (resolverId == Guid.Empty)
            throw new ArgumentException("ResolverId is required.", nameof(resolverId));

        ResolverId = resolverId;
        ChangeStatus(IncidentStatus.Assigned);
        SlaDueAtUtc = slaDueAtUtc;
    }

    public void UpdateSla(SlaStage stage, DateTime? dueAtUtc)
    {
        SlaStage = stage;
        SlaDueAtUtc = dueAtUtc;
        Touch();
    }

    public void PauseSla(DateTime pausedAtUtc)
    {
        SlaStage = SlaStage.Paused;
        Touch();
    }

    public void ResumeSla(DateTime resumedAtUtc)
    {
        SlaStage = SlaStage.Healthy;
        Touch();
    }

    // --- Read-only helpers ---

    public bool IsOpen =>
        Status is not (IncidentStatus.Resolved
                       or IncidentStatus.Closed
                       or IncidentStatus.Rejected);

    private void Touch()
    {
        UpdatedAtUtc = DateTime.UtcNow;
        ConcurrencyToken++;
    }
}
