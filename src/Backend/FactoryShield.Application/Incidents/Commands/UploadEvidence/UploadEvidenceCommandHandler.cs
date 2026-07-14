using System.Globalization;
using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Abstractions.Storage;
using FactoryShield.Application.Admin;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace FactoryShield.Application.Incidents.Commands.UploadEvidence;

/// <summary>
/// Implements the upload flow described in PRD §17 "Evidence":
///   1. Validate input (size, MIME, hash format)
///   2. Resolve incident by reference (must exist)
///   3. Upload bytes to object storage (S3 / MinIO) via IFileStorageService
///   4. Persist EvidenceFile metadata + TimelineEvent atomically
///   5. Return the storage key + URL-ready metadata
/// </summary>
public sealed class UploadEvidenceCommandHandler
    : IRequestHandler<UploadEvidenceCommand, UploadEvidenceResult>
{
    private readonly IIncidentRepository _incidents;
    private readonly IFileStorageService _storage;
    private readonly ICurrentUserService _currentUser;
    private readonly FileStorageOptions _storageOptions;
    private readonly INotificationBroadcaster _broadcaster;
    private readonly ILogger<UploadEvidenceCommandHandler> _logger;

    public UploadEvidenceCommandHandler(
        IIncidentRepository incidents,
        IFileStorageService storage,
        ICurrentUserService currentUser,
        IOptions<FileStorageOptions> storageOptions,
        INotificationBroadcaster broadcaster,
        ILogger<UploadEvidenceCommandHandler> logger)
    {
        _incidents = incidents;
        _storage = storage;
        _currentUser = currentUser;
        _storageOptions = storageOptions.Value;
        _broadcaster = broadcaster;
        _logger = logger;
    }

    public async Task<UploadEvidenceResult> Handle(
        UploadEvidenceCommand request,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        // Defense in depth for PRD §8.2 APR-04. The API endpoint already
        // excludes Approver from EvidenceUploadRoles, but handlers may be
        // invoked from non-HTTP callers (tests, jobs, message consumers).
        // Approvers are strictly READ-ONLY evidence consumers and must never
        // create new evidence records.
        if (_currentUser.Roles.Contains(RoleNames.Approver, StringComparer.OrdinalIgnoreCase) &&
            !_currentUser.Roles.Contains(RoleNames.Administrator, StringComparer.OrdinalIgnoreCase))
        {
            throw new UnauthorizedAccessException(
                "Approvers may view reporter evidence but cannot upload new evidence.");
        }

        if (string.IsNullOrWhiteSpace(request.IncidentReference))
            throw new ArgumentException("IncidentReference is required.", nameof(request));

        if (request.SizeBytes <= 0)
            throw new ArgumentOutOfRangeException(nameof(request), "SizeBytes must be > 0.");

        if (request.SizeBytes > _storageOptions.MaxUploadBytes)
            throw new InvalidOperationException(
                $"Evidence exceeds maximum permitted size of {_storageOptions.MaxUploadBytes} bytes.");

        if (_storageOptions.AllowedContentTypes.Length > 0 &&
            !_storageOptions.AllowedContentTypes.Contains(request.ContentType, StringComparer.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                $"Content-Type '{request.ContentType}' is not allowed by policy.");
        }

        if (string.IsNullOrWhiteSpace(request.ContentHashSha256) ||
            request.ContentHashSha256.Length != 64)
        {
            throw new ArgumentException(
                "ContentHashSha256 must be a 64-char SHA-256 hex digest.",
                nameof(request));
        }

        var incident = await _incidents.GetByReferenceAsync(
                request.IncidentReference, cancellationToken)
            ?? throw new KeyNotFoundException(
                $"Incident '{request.IncidentReference}' not found.");

        // 1. Compose storage key. Schema: incidents/{reference}/{evidenceId}{ext}
        var ext = Path.GetExtension(request.FileName);
        if (string.IsNullOrWhiteSpace(ext)) ext = ".bin";
        var evidenceId = Guid.NewGuid();
        var key = string.Create(CultureInfo.InvariantCulture,
            $"incidents/{incident.Reference}/{evidenceId}{ext}");

        // 2. Upload to object storage (PRD §17).
        var upload = await _storage.UploadAsync(
            new FileStorageUploadRequest(
                Key: key,
                ContentType: request.ContentType,
                Content: request.Content,
                Metadata: new Dictionary<string, string>
                {
                    ["incident_reference"] = incident.Reference,
                    ["uploaded_by"] = _currentUser.UserId?.ToString() ?? "anonymous",
                    ["sha256"] = request.ContentHashSha256
                }),
            cancellationToken);

        // 3. Persist metadata + a TimelineEvent atomically (PRD §10.4).
        var evidence = new EvidenceFile(
            incidentId: incident.Id,
            storageKey: upload.StorageKey,
            bucket: upload.Bucket,
            fileName: request.FileName,
            contentType: request.ContentType,
            sizeBytes: upload.SizeBytes,
            contentHashSha256: request.ContentHashSha256,
            visibility: request.Visibility,
            uploadedById: _currentUser.UserId);

        evidence.MarkUploaded();

        await _incidents.AddEvidenceFileAsync(evidence, cancellationToken);

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.EvidenceUploaded,
            actorId: _currentUser.UserId,
            occurredAtUtc: DateTime.UtcNow,
            relatedEntityId: evidence.Id,
            summary: $"Evidence '{request.FileName}' uploaded ({request.SizeBytes} bytes).");

        await _incidents.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidents.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Evidence {EvidenceId} uploaded for incident {Reference} to {Bucket}/{Key}.",
            evidence.Id, incident.Reference, upload.Bucket, upload.StorageKey);

        // Real-time push (PRD §14 — "Evidence uploaded"). The approver and
        // resolver chains see the new evidence immediately so review and
        // investigation timelines refresh without a manual page reload.
        await TryBroadcastEvidenceUploadedAsync(incident, evidence, cancellationToken);

        return new UploadEvidenceResult(
            EvidenceId: evidence.Id,
            StorageKey: upload.StorageKey,
            Bucket: upload.Bucket,
            SizeBytes: upload.SizeBytes,
            ContentHashSha256: request.ContentHashSha256,
            UploadStatus: evidence.UploadStatus);
    }

    private async Task TryBroadcastEvidenceUploadedAsync(
        Incident incident,
        EvidenceFile evidence,
        CancellationToken cancellationToken)
    {
        try
        {
            var targeted = new List<Guid>(capacity: 2);
            if (incident.ApproverId is { } aid && aid != Guid.Empty) targeted.Add(aid);
            if (incident.ResolverId is { } rid && rid != Guid.Empty) targeted.Add(rid);

            var audience = new NotificationAudience(
                UserIds: targeted.Distinct().ToArray(),
                Roles: new[] { RoleNames.GovernanceOrAdmin });

            await _broadcaster.BroadcastAsync(
                audience,
                NotificationKind.EvidenceUploaded,
                NotificationSeverity.Info,
                $"New evidence on {incident.Reference}",
                $"\"{evidence.FileName}\" — {evidence.SizeBytes:N0} bytes ({evidence.ContentType}).",
                incidentReference: incident.Reference,
                incidentId: incident.Id,
                metadata: new Dictionary<string, string>(StringComparer.Ordinal)
                {
                    ["evidenceId"] = evidence.Id.ToString("N"),
                    ["contentType"] = evidence.ContentType,
                    ["sizeBytes"] = evidence.SizeBytes.ToString(),
                },
                cancellationToken: cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to push evidence-uploaded notification for {Reference}.",
                incident.Reference);
        }
    }
}
