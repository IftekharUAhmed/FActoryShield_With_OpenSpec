using FactoryShield.Application.Abstractions.Storage;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace FactoryShield.Infrastructure.Storage;

/// <summary>
/// Local-disk implementation of <see cref="IFileStorageService"/> used when
/// <c>Storage:Provider</c> is set to <c>"Local"</c> — typically in
/// development or integration tests so the API does not require an
/// S3-compatible endpoint to be reachable.
///
/// The bytes are streamed to a path under the configured
/// <see cref="LocalStorageOptions.RootPath"/> (defaulting to
/// <c>{AppContext.BaseDirectory}/wwwroot/uploads</c>). The destination
/// directory is created on demand so an empty fresh checkout still accepts
/// the first evidence upload (PRD §17 — Evidence — Object storage).
/// </summary>
public sealed class LocalFileStorageService : IFileStorageService
{
    private readonly FileStorageOptions _options;
    private readonly ILogger<LocalFileStorageService> _logger;

    public LocalFileStorageService(
        IOptions<FileStorageOptions> options,
        ILogger<LocalFileStorageService> logger)
    {
        _options = options.Value;
        _logger = logger;
    }

    /// <summary>
    /// Resolves the absolute on-disk path for the supplied storage key.
    /// Centralised so <see cref="UploadAsync"/>, <see cref="DeleteAsync"/>
    /// and <see cref="ExistsAsync"/> all share the same path-traversal
    /// defence (rejecting keys that escape the configured root).
    /// </summary>
    private string ResolvePath(string storageKey)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
            throw new ArgumentException("StorageKey is required.", nameof(storageKey));

        // Reject path-traversal attempts before the OS call so a malicious
        // caller cannot escape the configured root with "../" segments.
        if (storageKey.Contains("..", StringComparison.Ordinal))
            throw new StorageUnavailableException(
                provider: "Local",
                message: $"Storage key '{storageKey}' contains a path-traversal segment.");

        var root = string.IsNullOrWhiteSpace(_options.Local.RootPath)
            ? Path.Combine(AppContext.BaseDirectory, "wwwroot", "uploads")
            : Path.GetFullPath(_options.Local.RootPath);

        var relative = storageKey
            .Replace('/', Path.DirectorySeparatorChar)
            .Replace('\\', Path.DirectorySeparatorChar);

        // Strip any leading separators so Path.Combine treats the key as
        // relative to the root rather than anchored to a drive.
        relative = relative.TrimStart(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);

        var full = Path.GetFullPath(Path.Combine(root, relative));

        // Final defensive check: the resolved full path MUST remain under root.
        var rootWithSeparator = root.EndsWith(Path.DirectorySeparatorChar)
            ? root
            : root + Path.DirectorySeparatorChar;
        if (!full.StartsWith(rootWithSeparator, StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(full, root, StringComparison.OrdinalIgnoreCase))
        {
            throw new StorageUnavailableException(
                provider: "Local",
                message: $"Storage key '{storageKey}' resolves outside of the configured root.");
        }

        return full;
    }

    public async Task<FileStorageUploadResult> UploadAsync(
        FileStorageUploadRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request is null) throw new ArgumentNullException(nameof(request));
        if (string.IsNullOrWhiteSpace(request.Key))
            throw new ArgumentException("Key is required.", nameof(request));

        var fullPath = ResolvePath(request.Key);
        var directory = Path.GetDirectoryName(fullPath);

        if (string.IsNullOrEmpty(directory))
            throw new StorageUnavailableException(
                "Local",
                $"Storage key '{request.Key}' resolves to an empty directory.");

        // *** THE CRITICAL FIX ***
        // The previous backend did not guarantee this directory existed before
        // the FileStream tried to write the file, so the first upload on a
        // fresh checkout blew up with HTTP 500 from a DirectoryNotFoundException.
        // Directory.CreateDirectory is a no-op when the directory already
        // exists, so this is safe to call on every upload.
        Directory.CreateDirectory(directory);

        long size;
        try
        {
            await using var fs = new FileStream(
                fullPath,
                FileMode.Create,
                FileAccess.Write,
                FileShare.None,
                bufferSize: 81920,
                useAsync: true);
            await request.Content.CopyToAsync(fs, cancellationToken).ConfigureAwait(false);
            size = fs.Length;
        }
        catch (IOException ex)
        {
            _logger.LogError(ex,
                "Local file storage: failed to write evidence to '{Path}'.", fullPath);
            throw new StorageUnavailableException(
                "Local",
                $"Failed to write evidence to '{fullPath}'.", ex);
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogError(ex,
                "Local file storage: insufficient permissions to write '{Path}'.", fullPath);
            throw new StorageUnavailableException(
                "Local",
                $"Insufficient permissions to write evidence to '{fullPath}'.", ex);
        }

        _logger.LogInformation(
            "Local file storage: wrote {Bytes} bytes to {Bucket}/{Key} (path={Path}).",
            size, _options.Local.Bucket, request.Key, fullPath);

        return new FileStorageUploadResult(
            StorageKey: request.Key,
            Bucket: _options.Local.Bucket,
            SizeBytes: size,
            Checksum: null);
    }

    public Task<string?> GetPresignedDownloadUrlAsync(
        string storageKey,
        TimeSpan lifetime,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
            throw new ArgumentException("StorageKey is required.", nameof(storageKey));

        // The local provider does not produce presigned URLs — the static-files
        // middleware serves the file under /uploads/{key}. Returning null lets
        // the controller fall back to a server-served stream path.
        return Task.FromResult<string?>(null);
    }

    public Task<bool> DeleteAsync(string storageKey, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
            throw new ArgumentException("StorageKey is required.", nameof(storageKey));

        try
        {
            var fullPath = ResolvePath(storageKey);
            if (!File.Exists(fullPath)) return Task.FromResult(true); // idempotent
            File.Delete(fullPath);
            return Task.FromResult(true);
        }
        catch (IOException ex)
        {
            _logger.LogWarning(ex,
                "Local file storage: failed to delete '{Key}'.", storageKey);
            return Task.FromResult(false);
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogWarning(ex,
                "Local file storage: insufficient permissions to delete '{Key}'.", storageKey);
            return Task.FromResult(false);
        }
    }

    public Task<bool> ExistsAsync(string storageKey, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
            throw new ArgumentException("StorageKey is required.", nameof(storageKey));

        try
        {
            return Task.FromResult(File.Exists(ResolvePath(storageKey)));
        }
        catch (StorageUnavailableException)
        {
            return Task.FromResult(false);
        }
    }

    /// <summary>
    /// Local implementation of <see cref="IFileStorageService.DownloadAsync"/>.
    /// Returns a read-shareable <see cref="FileStream"/> positioned at the
    /// start. Returns <c>null</c> when the file is missing so the controller
    /// layer can issue a clean HTTP 404 — never throws <see cref="FileNotFoundException"/>
    /// back to the boundary.
    /// </summary>
    public Task<Stream?> DownloadAsync(string storageKey, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
            throw new ArgumentException("StorageKey is required.", nameof(storageKey));

        try
        {
            var fullPath = ResolvePath(storageKey);
            if (!File.Exists(fullPath))
            {
                _logger.LogWarning(
                    "Local file storage: download miss — object '{Key}' is not on disk.",
                    storageKey);
                return Task.FromResult<Stream?>(null);
            }

            // FileShare.Read lets concurrent audit / preview fetches read the
            // bytes while the stream is open. The caller (controller) MUST
            // dispose the stream once it has finished writing it to the
            // response, otherwise the file handle will leak.
            Stream stream = new FileStream(
                fullPath,
                FileMode.Open,
                FileAccess.Read,
                FileShare.Read,
                bufferSize: 81920,
                useAsync: true);
            return Task.FromResult<Stream?>(stream);
        }
        catch (StorageUnavailableException)
        {
            // Path-traversal or out-of-root — surface as a 404 rather than a
            // 5xx so the UI can degrade gracefully.
            return Task.FromResult<Stream?>(null);
        }
    }
}
