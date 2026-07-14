namespace FactoryShield.Domain.Enums;

/// <summary>
/// Canonical lifecycle event types emitted to the immutable timeline.
/// PRD Section 9.3 enumerates the production minimum set.
/// </summary>
public enum TimelineEventType
{
    IncidentCreated = 0,
    EvidenceUploaded = 1,
    OfflineSynced = 2,
    ApprovalClaimed = 3,
    ApprovalApproved = 4,
    ApprovalRejected = 5,
    RequestInfoSent = 6,
    ReporterClarified = 7,
    IncidentReclassified = 8,
    IncidentEscalated = 9,
    ResolverAssigned = 10,
    InvestigationSaved = 11,
    RootCauseSet = 12,
    CorrectiveActionCreated = 13,
    CorrectiveActionStatusChanged = 14,
    EvidenceValidated = 15,
    IncidentResolved = 16,
    CloseApprovalRequested = 17,
    IncidentClosed = 18,
    IncidentReopened = 19,
    CommentAdded = 20,
    ConfigChanged = 21,
    IdentityViewed = 22,
    DisputeOpened = 23,
    DisputeUpheld = 24,
    DisputeRejected = 25,
    DisputeReopened = 26,

    /// <summary>
    /// Approver voluntarily released a Claimed incident back to the
    /// queue. Distinct from a claim being lost to a race.
    /// </summary>
    ApprovalReleased = 27
}
