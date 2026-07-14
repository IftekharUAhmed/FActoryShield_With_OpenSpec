namespace FactoryShield.Application.Abstractions.Storage;

/// <summary>
/// Provider-agnostic object storage boundary for evidence files.
/// Lives in the Application layer (PRD Clean Architecture rule) so handlers
/// never depend on AWS / MinIO directly. The Infrastructure layer supplies
/// the S3-compatible implementation against AWS S3 in production and MinIO
/// in local / dev deployments (PRD §17 — Evidence).
/// </summary>
public interface IFileStorageService
{
    /// <summary>
    /// Uploads a stream to object storage and returns the resolved storage key
    /// and a short-lived presigned read URL when supported.
    /// </summary>
    Task<FileStorageUploadResult> UploadAsync(
        FileStorageUploadRequest request,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Returns a time-limited presigned URL the client can use to fetch the
    /// object directly. Returns null when the provider does not support
    /// presigned URLs (server-served downloads must be used instead).
    /// </summary>
    Task<string?> GetPresignedDownloadUrlAsync(
        string storageKey,
        TimeSpan lifetime,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Deletes the object — idempotent: returns true when the object is
    /// removed or already absent.
    /// </summary>
    Task<bool> DeleteAsync(
        string storageKey,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Used by post-upload hooks to probe whether the object is actually
    /// present (and optionally its ETag / checksum). Returns false when the
    /// object is missing or unreadable.
    /// </summary>
    Task<bool> ExistsAsync(
        string storageKey,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Streams the object bytes back to the caller for the secure download
    /// endpoint (PRD §8.2 APR-04, §8.3 RES-02 — Approver / Resolver MUST be
    /// able to view evidence). Returns <c>null</c> when the object is absent
    /// so the controller can map that to HTTP 404 instead of bubbling up an
    /// exception. The returned stream is read once and MUST be disposed by
    /// the caller (the controller wraps it in a <see cref="FileStreamResult"/>).
    /// </summary>
    Task<Stream?> DownloadAsync(
        string storageKey,
        CancellationToken cancellationToken = default);
}

public sealed record FileStorageUploadRequest(
    string Key,
    string ContentType,
    Stream Content,
    IDictionary<string, string>? Metadata = null);

public sealed record FileStorageUploadResult(
    string StorageKey,
    string Bucket,
    long SizeBytes,
    string? Checksum);
