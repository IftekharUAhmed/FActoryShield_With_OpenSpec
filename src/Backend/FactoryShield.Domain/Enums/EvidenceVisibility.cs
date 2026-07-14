namespace FactoryShield.Domain.Enums;

/// <summary>
/// Visibility scope for an evidence file (PRD §15.3).
/// Standard (Reporter) is visible to all workflow participants;
/// Confidential is gated to authorized approver and compliance roles and
/// any reveal must be written to identity_access_audit.
/// </summary>
public enum EvidenceVisibility
{
    Standard = 0,
    Confidential = 1,
    Restricted = 2
}
