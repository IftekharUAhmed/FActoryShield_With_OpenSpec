namespace FactoryShield.Domain.Enums;

/// <summary>
/// Incident severity classification. Drives routing, SLA, and notifications.
/// </summary>
public enum Severity
{
    Low = 0,
    Medium = 1,
    High = 2,
    Critical = 3
}
