namespace FactoryShield.Application.Abstractions.Storage;

/// <summary>
/// Raised by <see cref="IFileStorageService"/> implementations when the
/// backing object store is unreachable, returns 5xx, refuses credentials, or
/// cannot accept the upload for any other infrastructure reason. The
/// controller boundary maps this to HTTP 502 Bad Gateway so the frontend
/// can distinguish a transient storage outage from a real 500
/// (PRD §17 — Evidence — Object storage).
/// </summary>
public sealed class StorageUnavailableException : InvalidOperationException
{
    /// <summary>
    /// Logical provider name (e.g. <c>"S3"</c>, <c>"Local"</c>, <c>"MinIO"</c>)
    /// so log aggregation can attribute the outage without parsing the message.
    /// </summary>
    public string Provider { get; }

    public StorageUnavailableException(string provider, string message, Exception? inner = null)
        : base(message, inner)
    {
        Provider = provider;
    }
}
