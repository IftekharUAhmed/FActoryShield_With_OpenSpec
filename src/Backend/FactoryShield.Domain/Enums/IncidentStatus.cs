namespace FactoryShield.Domain.Enums;

/// <summary>
/// Canonical lifecycle status for an Incident.
/// Values match PRD Section 9.1 (production status set).
/// </summary>
public enum IncidentStatus
{
    Draft = 0,
    OfflineQueued = 1,
    Submitted = 2,
    Claimed = 3,
    PendingReporterInput = 4,
    Approved = 5,
    Rejected = 6,
    Assigned = 7,
    InInvestigation = 8,
    RootCauseIdentified = 9,
    CapaOpen = 10,
    CapaInProgress = 11,
    PendingCloseApproval = 12,
    Resolved = 13,
    Closed = 14,
    Escalated = 15,
    Reopened = 16
}
