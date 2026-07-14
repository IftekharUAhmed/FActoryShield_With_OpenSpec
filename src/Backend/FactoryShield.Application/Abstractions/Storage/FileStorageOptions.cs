namespace FactoryShield.Application.Abstractions.Storage;

/// <summary>
/// Strongly-typed binding for object-storage configuration. Bound from the
/// <c>Storage</c> section of appsettings so the Application layer can reference
/// the option type without taking a dependency on the Infrastructure package.
/// </summary>
public sealed class FileStorageOptions
{
    public const string SectionName = "Storage";

    /// <summary>
    /// Logical provider key — currently <c>S3</c> (AWS S3 / MinIO). Reserved for
    /// future providers (Azure Blob, GCS) without touching handlers.
    /// </summary>
    public string Provider { get; set; } = "S3";

    /// <summary>
    /// Default bucket name used when the caller does not supply one. Production
    /// must override this through configuration / environment overrides.
    /// </summary>
    public string Bucket { get; set; } = "factoryshield-evidence";

    public S3StorageOptions S3 { get; set; } = new();

    /// <summary>
    /// Local-disk provider settings. Used when <see cref="Provider"/> is
    /// <c>"Local"</c> — typically in development / integration tests so the
    /// API does not require an S3-compatible endpoint to be reachable.
    /// Production should keep <see cref="Provider"/> = <c>"S3"</c>.
    /// </summary>
    public LocalStorageOptions Local { get; set; } = new();

    /// <summary>
    /// Maximum permitted upload size in bytes — enforced at the request boundary
    /// (PRD §17 — Evidence — validation). Defaults to 25 MiB; production should
    /// tune against retention and tamper-evidence constraints.
    /// </summary>
    public long MaxUploadBytes { get; set; } = 25L * 1024 * 1024;

    /// <summary>
    /// Comma-separated MIME types that may be uploaded — empty list means allow all.
    /// </summary>
    public string[] AllowedContentTypes { get; set; } = Array.Empty<string>();
}

public sealed class S3StorageOptions
{
    /// <summary>
    /// Optional service URL — set this to a MinIO endpoint (e.g.
    /// <c>http://minio:9000</c>) for local/dev; leave blank to default to AWS.
    /// </summary>
    public string? ServiceUrl { get; set; }

    public string Region { get; set; } = "us-east-1";

    /// <summary>
    /// Forces path-style addressing (MinIO / local). When false the SDK uses
    /// virtual-hosted style which is the AWS default.
    /// </summary>
    public bool ForcePathStyle { get; set; }

    /// <summary>
    /// Optional access key. When empty the SDK falls back to the
    /// ambient credential provider chain (instance profile, env vars, etc.).
    /// </summary>
    public string? AccessKey { get; set; }

    public string? SecretKey { get; set; }
}

/// <summary>
/// Settings for the local-disk provider used in development / integration.
/// </summary>
public sealed class LocalStorageOptions
{
    /// <summary>
    /// Absolute filesystem path under which evidence blobs are stored. When
    /// left blank the storage service defaults to
    /// <c>{AppContext.BaseDirectory}/wwwroot/uploads</c>, which the API can
    /// serve back via the static-files middleware for the Attachments tab.
    /// </summary>
    public string RootPath { get; set; } = string.Empty;

    /// <summary>
    /// Logical bucket name persisted alongside <c>storage_key</c> in the
    /// <c>evidence_files</c> row so the layout stays identical regardless of
    /// provider. Defaults to <c>"local"</c>.
    /// </summary>
    public string Bucket { get; set; } = "local";
}
