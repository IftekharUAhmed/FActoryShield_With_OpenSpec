namespace FactoryShield.Domain.Enums;

/// <summary>
/// Lifecycle of an evidence file as it moves through object storage and
/// post-upload validation (PRD §10.3 evidence_files scan/upload/retry).
/// </summary>
public enum EvidenceUploadStatus
{
    Pending = 0,
    Uploaded = 1,
    Validated = 2,
    Failed = 3,
    Rejected = 4
}
