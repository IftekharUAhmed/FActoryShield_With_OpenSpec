using FactoryShield.Domain.Enums;

namespace FactoryShield.Domain.Entities;

/// <summary>
/// Resolver investigation record for an <see cref="Incident"/> (PRD §8.3, RES-03).
/// Holds investigation notes, root cause, findings, risk level, immediate
/// actions, lessons learned, and checklist completion state.
/// One-to-one with Incident — the latest save wins.
/// </summary>
public sealed class Investigation
{
    public Guid Id { get; private init; }

    public Guid IncidentId { get; private init; }
    public Incident Incident { get; private set; } = default!;

    public Guid InvestigatorId { get; private init; }
    public AppUser Investigator { get; private set; } = default!;

    public DateTime? StartedAtUtc { get; private set; }
    public DateTime? TargetCompletionAtUtc { get; private set; }

    public string? Notes { get; private set; }
    public string? Findings { get; private set; }
    public string? ImmediateAction { get; private set; }
    public string? LessonsLearned { get; private set; }

    public Severity RiskLevel { get; private set; } = Severity.Low;

    /// <summary>
    /// Free-form root cause text. Production replaces this with a controlled
    /// vocabulary (PRD RES-04) when the root_cause_library table is seeded.
    /// </summary>
    public string? RootCause { get; private set; }

    public bool ChecklistCompleted { get; private set; }

    public DateTime CreatedAtUtc { get; private init; }
    public DateTime UpdatedAtUtc { get; private set; }

    private Investigation() { }

    public Investigation(Guid incidentId, Guid investigatorId)
    {
        if (incidentId == Guid.Empty)
            throw new ArgumentException("IncidentId is required.", nameof(incidentId));
        if (investigatorId == Guid.Empty)
            throw new ArgumentException("InvestigatorId is required.", nameof(investigatorId));

        Id = Guid.NewGuid();
        IncidentId = incidentId;
        InvestigatorId = investigatorId;
        CreatedAtUtc = DateTime.UtcNow;
        UpdatedAtUtc = CreatedAtUtc;
    }

    public void Update(
        DateTime? startedAtUtc,
        DateTime? targetCompletionAtUtc,
        string? notes,
        string? findings,
        string? immediateAction,
        string? lessonsLearned,
        Severity? riskLevel,
        string? rootCause,
        bool checklistCompleted)
    {
        StartedAtUtc = startedAtUtc;
        TargetCompletionAtUtc = targetCompletionAtUtc;
        Notes = string.IsNullOrWhiteSpace(notes) ? null : notes.Trim();
        Findings = string.IsNullOrWhiteSpace(findings) ? null : findings.Trim();
        ImmediateAction = string.IsNullOrWhiteSpace(immediateAction) ? null : immediateAction.Trim();
        LessonsLearned = string.IsNullOrWhiteSpace(lessonsLearned) ? null : lessonsLearned.Trim();
        if (riskLevel.HasValue) RiskLevel = riskLevel.Value;
        RootCause = string.IsNullOrWhiteSpace(rootCause) ? null : rootCause.Trim();
        ChecklistCompleted = checklistCompleted;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}