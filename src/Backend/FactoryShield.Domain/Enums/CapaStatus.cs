namespace FactoryShield.Domain.Enums;

/// <summary>
/// Lifecycle status of a Corrective and Preventive Action (CAPA).
/// </summary>
public enum CapaStatus
{
    Open = 0,
    InProgress = 1,
    Completed = 2,
    Verified = 3,
    Overdue = 4,
    Cancelled = 5
}
