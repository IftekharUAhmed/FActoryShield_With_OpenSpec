using FactoryShield.Domain.Enums;

namespace FactoryShield.Domain.Entities;

/// <summary>
/// Evidence file attached to an incident — either at submission (Reporter, PRD REP-03)
/// or as part of a CAPA verification or resolution (PRD RES-06).
/// The bytes live in object storage (S3 / MinIO) — only metadata and the storage
/// key are persisted here (PRD §10.3 evidence_files entity, PRD §17 "Evidence —
/// Object storage, validation, malware scan, retry").
/// </summary>
public sealed class EvidenceFile
{
    public Guid Id { get; private init; }

    public Guid IncidentId { get; private init; }
    public Incident Incident { get; private set; } = default!;

    /// <summary>
    /// Object storage key (e.g. <c>incidents/{reference}/{guid}.jpg</c>).
    /// The Infrastructure layer owns the concrete key schema.
    /// </summary>
    public string StorageKey { get; private init; } = default!;

    /// <summary>
    /// S3 bucket name, captured here so we can move keys between buckets
    /// without rewriting the storage location at read time.
    /// </summary>
    public string Bucket { get; private init; } = default!;

    /// <summary>Original filename as uploaded by the user.</summary>
    public string FileName { get; private init; } = default!;

    public string ContentType { get; private init; } = default!;
    public long SizeBytes { get; private init; }

    /// <summary>
    /// SHA-256 of the uploaded bytes — used for integrity verification and
    /// for idempotent retries (PRD §10.4, GOV-02).
    /// </summary>
    public string ContentHashSha256 { get; private init; } = default!;

    /// <summary>
    /// Visibility scope per PRD §15.3 — confidential evidence is hidden from
    /// standard users and logged when revealed.
    /// </summary>
    public EvidenceVisibility Visibility { get; private init; }

    public EvidenceUploadStatus UploadStatus { get; private set; } = EvidenceUploadStatus.Pending;
    public MalwareScanStatus ScanStatus { get; private set; } = MalwareScanStatus.Pending;

    public Guid? UploadedById { get; private init; }
    public AppUser? UploadedBy { get; private set; }

    public DateTime CreatedAtUtc { get; private init; }
    public DateTime? ValidatedAtUtc { get; private set; }

    public int RetryCount { get; private set; }

    private EvidenceFile() { }

    public EvidenceFile(
        Guid incidentId,
        string storageKey,
        string bucket,
        string fileName,
        string contentType,
        long sizeBytes,
        string contentHashSha256,
        EvidenceVisibility visibility,
        Guid? uploadedById = null)
    {
        if (incidentId == Guid.Empty)
            throw new ArgumentException("IncidentId is required.", nameof(incidentId));
        if (string.IsNullOrWhiteSpace(storageKey))
            throw new ArgumentException("StorageKey is required.", nameof(storageKey));
        if (string.IsNullOrWhiteSpace(bucket))
            throw new ArgumentException("Bucket is required.", nameof(bucket));
        if (string.IsNullOrWhiteSpace(fileName))
            throw new ArgumentException("FileName is required.", nameof(fileName));
        if (string.IsNullOrWhiteSpace(contentType))
            throw new ArgumentException("ContentType is required.", nameof(contentType));
        if (string.IsNullOrWhiteSpace(contentHashSha256))
            throw new ArgumentException("ContentHash is required.", nameof(contentHashSha256));
        if (sizeBytes < 0)
            throw new ArgumentOutOfRangeException(nameof(sizeBytes), "Size cannot be negative.");

        Id = Guid.NewGuid();
        IncidentId = incidentId;
        StorageKey = storageKey.Trim();
        Bucket = bucket.Trim();
        FileName = fileName.Trim();
        ContentType = contentType.Trim();
        SizeBytes = sizeBytes;
        ContentHashSha256 = contentHashSha256.Trim().ToLowerInvariant();
        Visibility = visibility;
        UploadedById = uploadedById;
        CreatedAtUtc = DateTime.UtcNow;
    }

    public void MarkUploaded()
    {
        UploadStatus = EvidenceUploadStatus.Uploaded;
    }

    public void MarkValidated(MalwareScanStatus scanStatus)
    {
        ScanStatus = scanStatus;
        ValidatedAtUtc = DateTime.UtcNow;
        if (scanStatus == MalwareScanStatus.Clean)
        {
            UploadStatus = EvidenceUploadStatus.Validated;
        }
        else
        {
            UploadStatus = EvidenceUploadStatus.Rejected;
        }
    }

    public void RecordRetry()
    {
        if (RetryCount >= 5)
            throw new InvalidOperationException("Evidence upload exceeded maximum retry attempts.");
        RetryCount++;
    }
}
