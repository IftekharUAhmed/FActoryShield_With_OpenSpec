using FactoryShield.Domain.Enums;

namespace FactoryShield.Domain.Entities;

/// <summary>
/// Corrective and Preventive Action (CAPA) linked to an <see cref="Incident"/>.
/// Replaces the MVP <c>corrective_action_stubs</c> with a full lifecycle entity.
/// Completed &amp; Verified CAPAs lock against further edits per PRD RES-09.
/// </summary>
public sealed class CorrectiveAction
{
    public Guid Id { get; private init; }

    public Guid IncidentId { get; private init; }
    public Incident Incident { get; private set; } = default!;

    public string Title { get; private set; } = default!;
    public string? Description { get; private set; }

    public CapaStatus Status { get; private set; } = CapaStatus.Open;

    /// <summary>
    /// Priority influences display ordering and notification triggers.
    /// </summary>
    public Severity Priority { get; private set; }

    /// <summary>
    /// User responsible for executing this action.
    /// </summary>
    public Guid OwnerId { get; private init; }
    public AppUser Owner { get; private set; } = default!;

    public DateTime? DueAtUtc { get; private set; }

    /// <summary>
    /// 0..100 — populated by the Resolver as work progresses.
    /// </summary>
    public int CompletionPercentage { get; private set; }

    /// <summary>
    /// Verification method (e.g. "DocumentReview", "OnSiteInspection"). Free-form
    /// until production configuration introduces a controlled vocabulary.
    /// </summary>
    public string? VerificationMethod { get; private set; }

    public decimal? EstimatedCost { get; private set; }

    public DateTime CreatedAtUtc { get; private init; }
    public DateTime? CompletedAtUtc { get; private set; }
    public DateTime? VerifiedAtUtc { get; private set; }
    public Guid? VerifiedById { get; private set; }
    public AppUser? VerifiedBy { get; private set; }

    /// <summary>
    /// Once verified the CAPA becomes immutable (PRD RES-09).
    /// </summary>
    public bool IsLocked => Status == CapaStatus.Verified;

    private CorrectiveAction() { }

    public CorrectiveAction(
        Guid incidentId,
        string title,
        Guid ownerId,
        Severity priority,
        string? description = null,
        DateTime? dueAtUtc = null,
        string? verificationMethod = null,
        decimal? estimatedCost = null)
    {
        if (incidentId == Guid.Empty)
            throw new ArgumentException("IncidentId is required.", nameof(incidentId));
        if (ownerId == Guid.Empty)
            throw new ArgumentException("OwnerId is required.", nameof(ownerId));
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("Title is required.", nameof(title));
        if (estimatedCost is < 0)
            throw new ArgumentOutOfRangeException(nameof(estimatedCost), "Estimated cost cannot be negative.");

        Id = Guid.NewGuid();
        IncidentId = incidentId;
        Title = title.Trim();
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        Priority = priority;
        OwnerId = ownerId;
        DueAtUtc = dueAtUtc;
        VerificationMethod = string.IsNullOrWhiteSpace(verificationMethod)
            ? null
            : verificationMethod.Trim();
        EstimatedCost = estimatedCost;
        CreatedAtUtc = DateTime.UtcNow;
        Status = CapaStatus.Open;
        CompletionPercentage = 0;
    }

    public void UpdateProgress(int completionPercentage, CapaStatus status)
    {
        if (IsLocked)
            throw new InvalidOperationException("Verified CAPAs cannot be modified.");

        var clamped = Math.Clamp(completionPercentage, 0, 100);
        if (clamped != completionPercentage)
            throw new ArgumentOutOfRangeException(nameof(completionPercentage), "Must be between 0 and 100.");

        CompletionPercentage = clamped;
        Status = status;

        if (status == CapaStatus.Completed && CompletedAtUtc is null)
            CompletedAtUtc = DateTime.UtcNow;
    }

    public void Verify(Guid verifiedById)
    {
        if (verifiedById == Guid.Empty)
            throw new ArgumentException("VerifiedById is required.", nameof(verifiedById));
        if (Status != CapaStatus.Completed)
            throw new InvalidOperationException("Only completed CAPAs can be verified.");

        Status = CapaStatus.Verified;
        VerifiedAtUtc = DateTime.UtcNow;
        VerifiedById = verifiedById;
    }
}
