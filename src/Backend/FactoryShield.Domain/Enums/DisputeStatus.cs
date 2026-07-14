namespace FactoryShield.Domain.Enums;

/// <summary>
/// Lifecycle of an incident dispute (PRD §8.4 GOV-04).
/// </summary>
public enum DisputeStatus
{
    /// <summary>Just raised by a stakeholder; awaiting Governance pickup.</summary>
    Opened = 0,

    /// <summary>A Governance actor has claimed the row for review.</summary>
    UnderReview = 1,

    /// <summary>Dispute upheld — the prior outcome is overturned (typically reopens the incident).</summary>
    Upheld = 2,

    /// <summary>Dispute rejected — prior outcome stands.</summary>
    Rejected = 3,

    /// <summary>Dispute escalated — kicked to a higher tier for second-look.</summary>
    Reopened = 4,
}
