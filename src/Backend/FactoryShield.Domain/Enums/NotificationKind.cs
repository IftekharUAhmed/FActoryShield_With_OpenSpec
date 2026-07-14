namespace FactoryShield.Domain.Enums;

/// <summary>
/// Notification kinds emitted by the trigger matrix (PRD §14).
/// Critical and compliance kinds are not user-mutable.
/// </summary>
public enum NotificationKind
{
    IncidentSubmitted = 0,
    IncidentAssigned = 1,
    InvestigationSaved = 2,
    CorrectiveActionCreated = 3,
    CorrectiveActionOverdue = 4,
    CorrectiveActionCompleted = 5,
    EvidenceUploaded = 6,
    EvidenceValidationFailed = 7,
    SlaWarning = 8,
    SlaBreach = 9,
    EscalationCreated = 10,
    EscalationAcknowledged = 11,
    EscalationResolved = 12,
    IncidentResolved = 13,
    IncidentClosed = 14,
    IncidentReopened = 15,
    IdentityAccessViewed = 16,
    IncidentUpdated = 17
}
