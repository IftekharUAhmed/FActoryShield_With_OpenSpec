using FactoryShield.Domain.Enums;

namespace FactoryShield.Domain.Entities;

/// <summary>
/// Stakeholder dispute against an incident's outcome (PRD §8.4 GOV-04).
/// Any participant in the workflow (Reporter, Approver, Resolver, System
/// Admin) may OPEN a dispute. Governance owns the lifecycle to either
/// confirm (upheld → reopens the incident), reject (closes the dispute with
/// rationale), or escalate to a higher tier. The entity mirrors the
/// production <c>disputes</c> table from PRD §10.3 and is append-only for
/// the workflow transitions to preserve audit (PRD §10.4).
/// </summary>
public sealed class Dispute
{
    public Guid Id { get; private init; }

    public Guid IncidentId { get; private init; }
    public Incident Incident { get; private set; } = default!;

    public Guid RaisedById { get; private init; }
    public AppUser RaisedBy { get; private set; } = default!;

    /// <summary>
    /// What decision the dispute is challenging.
    /// </summary>
    public DisputeTarget Target { get; private init; }

    public string Reason { get; private init; } = default!;

    public DisputeStatus Status { get; private set; } = DisputeStatus.Opened;

    /// <summary>
    /// Optional decision note recorded when Governance moves the dispute
    /// to <see cref="DisputeStatus.Upheld"/>, <see cref="DisputeStatus.Rejected"/>,
    /// or <see cref="DisputeStatus.Reopened"/>.
    /// </summary>
    public string? DecisionNote { get; private set; }

    public Guid? DecidedById { get; private set; }
    public AppUser? DecidedBy { get; private set; }

    public DateTime? DecidedAtUtc { get; private set; }

    public DateTime CreatedAtUtc { get; private init; }
    public DateTime UpdatedAtUtc { get; private set; }

    private Dispute() { }

    public Dispute(
        Guid incidentId,
        Guid raisedById,
        DisputeTarget target,
        string reason)
    {
        if (incidentId == Guid.Empty)
            throw new ArgumentException("IncidentId is required.", nameof(incidentId));
        if (raisedById == Guid.Empty)
            throw new ArgumentException("RaisedById is required.", nameof(raisedById));
        if (string.IsNullOrWhiteSpace(reason))
            throw new ArgumentException("Reason is required.", nameof(reason));

        Id = Guid.NewGuid();
        IncidentId = incidentId;
        RaisedById = raisedById;
        Target = target;
        Reason = reason.Trim();
        Status = DisputeStatus.Opened;
        CreatedAtUtc = DateTime.UtcNow;
        UpdatedAtUtc = CreatedAtUtc;
    }

    /// <summary>
    /// Transition the dispute into <c>UnderReview</c> when a Governance
    /// actor picks the row up off the queue. Idempotent — calling this on
    /// an already-under-review or already-decided dispute is a no-op.
    /// </summary>
    public void MarkUnderReview()
    {
        if (Status is DisputeStatus.Upheld or DisputeStatus.Rejected or DisputeStatus.Reopened)
            return;
        if (Status == DisputeStatus.UnderReview) return;
        Status = DisputeStatus.UnderReview;
        Touch();
    }

    /// <summary>
    /// Uphold the dispute (reopens the incident). The caller is responsible
    /// for emitting the matching <c>INCIDENT_REOPENED</c> / <c>DISPUTE_UPHELD</c>
    /// timeline events atomically with this transition.
    /// </summary>
    public void Uphold(Guid decidedById, string decisionNote)
    {
        if (decidedById == Guid.Empty)
            throw new ArgumentException("DecidedById is required.", nameof(decidedById));
        if (string.IsNullOrWhiteSpace(decisionNote))
            throw new ArgumentException("Decision note is required for an upheld dispute.", nameof(decisionNote));

        Status = DisputeStatus.Upheld;
        DecidedById = decidedById;
        DecisionNote = decisionNote.Trim();
        DecidedAtUtc = DateTime.UtcNow;
        Touch();
    }

    /// <summary>
    /// Reject the dispute (close with rationale, no workflow change).
    /// </summary>
    public void Reject(Guid decidedById, string decisionNote)
    {
        if (decidedById == Guid.Empty)
            throw new ArgumentException("DecidedById is required.", nameof(decidedById));
        if (string.IsNullOrWhiteSpace(decisionNote))
            throw new ArgumentException("Decision note is required for a rejected dispute.", nameof(decisionNote));

        Status = DisputeStatus.Rejected;
        DecidedById = decidedById;
        DecisionNote = decisionNote.Trim();
        DecidedAtUtc = DateTime.UtcNow;
        Touch();
    }

    private void Touch()
    {
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
