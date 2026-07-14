namespace FactoryShield.Domain.Enums;

/// <summary>
/// What decision the dispute is challenging (PRD §8.4 GOV-04).
/// </summary>
public enum DisputeTarget
{
    /// <summary>Disputing the approver's approve / reject decision.</summary>
    Approval = 0,

    /// <summary>Disputing a rejection by the approver chain.</summary>
    Rejection = 1,

    /// <summary>Disputing the resolver's resolution outcome.</summary>
    Resolution = 2,

    /// <summary>Disputing the escalator's escalation rationale.</summary>
    Escalation = 3,
}
