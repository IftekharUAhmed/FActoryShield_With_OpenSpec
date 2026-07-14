using Amazon;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using FactoryShield.Application.Abstractions.Storage;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace FactoryShield.Infrastructure.Storage;

/// <summary>
/// AWS S3 (or MinIO, when <c>ServiceUrl</c> is set) implementation of
/// <see cref="IFileStorageService"/>. Connection settings are bound from the
/// <c>Storage:S3</c> configuration section; ambient credentials are used when
/// no access/secret key is configured (PRD §17 — Evidence — Object storage).
/// </summary>
public sealed class S3FileStorageService : IFileStorageService
{
    private readonly IAmazonS3 _client;
    private readonly FileStorageOptions _options;
    private readonly ILogger<S3FileStorageService> _logger;

    public S3FileStorageService(
        IAmazonS3 client,
        IOptions<FileStorageOptions> options,
        ILogger<S3FileStorageService> logger)
    {
        _client = client;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<FileStorageUploadResult> UploadAsync(
        FileStorageUploadRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request is null) throw new ArgumentNullException(nameof(request));
        if (string.IsNullOrWhiteSpace(request.Key))
            throw new ArgumentException("Key is required.", nameof(request));

        var put = new PutObjectRequest
        {
            BucketName = _options.Bucket,
            Key = request.Key,
            ContentType = request.ContentType,
            InputStream = request.Content,
            AutoCloseStream = true,
            UseChunkEncoding = false
        };

        if (request.Metadata is not null)
        {
            foreach (var kvp in request.Metadata)
                put.Metadata.Add(kvp.Key, kvp.Value);
        }

        try
        {
            var response = await _client.PutObjectAsync(put, cancellationToken).ConfigureAwait(false);
            _logger.LogInformation(
                "Uploaded evidence object {Bucket}/{Key} (etag={Etag}).",
                _options.Bucket, request.Key, response.ETag);

            // PutObjectResponse in AWSSDK.S3 3.x does not expose the body size.
            // We return the supplied length so callers can store consistent metadata.
            return new FileStorageUploadResult(
                StorageKey: request.Key,
                Bucket: _options.Bucket,
                SizeBytes: request.Content.Length,
                Checksum: response.ETag);
        }
        catch (AmazonServiceException ex)
        {
            // *** THE CRITICAL FIX ***
            // Previously this caught only AmazonS3Exception, but the AWS SDK
            // throws the parent AmazonServiceException when:
            //   - No credentials are configured and the EC2 Instance Metadata
            //     Service is unreachable (the original 500 in the dev logs).
            //   - The ambient credential provider chain hits a non-S3 error.
            //   - A regional / signing error occurs.
            // Catching the parent class ensures every SDK failure is wrapped
            // in a StorageUnavailableException that the controller maps to
            // HTTP 502 Bad Gateway rather than letting a raw AWS exception
            // bubble up to a generic 500.
            _logger.LogError(ex,
                "S3 upload failed for {Bucket}/{Key}: {Status} {Code}.",
                _options.Bucket, request.Key, ex.StatusCode, ex.ErrorCode);
            throw new StorageUnavailableException(
                provider: "S3",
                message: $"Object upload failed: {ex.ErrorCode ?? ex.Message}",
                inner: ex);
        }
    }

    public async Task<string?> GetPresignedDownloadUrlAsync(
        string storageKey,
        TimeSpan lifetime,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
            throw new ArgumentException("StorageKey is required.", nameof(storageKey));

        try
        {
            var request = new GetPreSignedUrlRequest
            {
                BucketName = _options.Bucket,
                Key = storageKey,
                Expires = DateTime.UtcNow.Add(lifetime),
                Verb = HttpVerb.GET,
                Protocol = Protocol.HTTP
            };
            return await _client.GetPreSignedURLAsync(request).ConfigureAwait(false);
        }
        catch (AmazonS3Exception ex)
        {
            _logger.LogWarning(ex,
                "Could not generate presigned URL for {Bucket}/{Key}.",
                _options.Bucket, storageKey);
            return null;
        }
    }

    public async Task<bool> DeleteAsync(
        string storageKey,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
            throw new ArgumentException("StorageKey is required.", nameof(storageKey));

        try
        {
            await _client.DeleteObjectAsync(_options.Bucket, storageKey, cancellationToken)
                .ConfigureAwait(false);
            return true;
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            return true; // idempotent
        }
        catch (AmazonS3Exception ex)
        {
            _logger.LogError(ex,
                "Failed to delete {Bucket}/{Key}.",
                _options.Bucket, storageKey);
            return false;
        }
    }

    public async Task<bool> ExistsAsync(
        string storageKey,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
            throw new ArgumentException("StorageKey is required.", nameof(storageKey));

        try
        {
            await _client.GetObjectMetadataAsync(_options.Bucket, storageKey, cancellationToken)
                .ConfigureAwait(false);
            return true;
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            return false;
        }
    }

    /// <summary>
    /// Streams the bytes back from S3 / MinIO for the secure download
    /// endpoint (PRD §8.2 APR-04, §8.3 RES-02). Returns <c>null</c> when the
    /// object is missing so the controller can map that to HTTP 404 — never
    /// throws <see cref="AmazonS3Exception"/> back to the boundary for a
    /// missing object.
    /// </summary>
    public async Task<Stream?> DownloadAsync(
        string storageKey,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
            throw new ArgumentException("StorageKey is required.", nameof(storageKey));

        try
        {
            var response = await _client.GetObjectAsync(_options.Bucket, storageKey, cancellationToken)
                .ConfigureAwait(false);
            // The SDK auto-closes the HTTP response stream when disposed by
            // the controller's FileStreamResult, which is exactly what we want.
            return response.ResponseStream;
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            _logger.LogWarning(
                "S3 download miss — object {Bucket}/{Key} not found.",
                _options.Bucket, storageKey);
            return null;
        }
        catch (AmazonS3Exception ex)
        {
            _logger.LogError(ex,
                "S3 download failed for {Bucket}/{Key}: {Status} {Code}.",
                _options.Bucket, storageKey, ex.StatusCode, ex.ErrorCode);
            throw new StorageUnavailableException(
                provider: "S3",
                message: $"Object download failed: {ex.ErrorCode ?? ex.Message}",
                inner: ex);
        }
    }

    /// <summary>
    /// Builds an <see cref="AmazonS3Client"/> honoring the <c>ServiceUrl</c> /
    /// <c>ForcePathStyle</c> settings so a MinIO endpoint can be used seamlessly
    /// in development. When <c>ServiceUrl</c> is null, the default AWS endpoint
    /// resolver is used (production).
    /// </summary>
    public static IAmazonS3 CreateClient(FileStorageOptions options)
    {
        var s3 = options.S3 ?? new S3StorageOptions();
        var config = new AmazonS3Config
        {
            RegionEndpoint = RegionEndpoint.GetBySystemName(s3.Region ?? "us-east-1"),
            ForcePathStyle = s3.ForcePathStyle,
            UseHttp = !string.IsNullOrEmpty(s3.ServiceUrl)
        };

        if (!string.IsNullOrWhiteSpace(s3.ServiceUrl))
            config.ServiceURL = s3.ServiceUrl;

        if (!string.IsNullOrWhiteSpace(s3.AccessKey) && !string.IsNullOrWhiteSpace(s3.SecretKey))
        {
            var creds = new BasicAWSCredentials(s3.AccessKey, s3.SecretKey);
            return new AmazonS3Client(creds, config);
        }

        // Fall back to ambient credentials (instance profile / env vars).
        return new AmazonS3Client(config);
    }
}
