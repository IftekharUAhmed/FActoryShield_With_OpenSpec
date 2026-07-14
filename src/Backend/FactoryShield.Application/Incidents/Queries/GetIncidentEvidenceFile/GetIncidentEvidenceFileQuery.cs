using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Abstractions.Storage;
using MediatR;

namespace FactoryShield.Application.Incidents.Queries.GetIncidentEvidenceFile;

/// <summary>
/// Streams the bytes for a single evidence file attached to an incident
/// (PRD §8.2 APR-04 "Detail review", §8.3 RES-02 "Incident context",
/// §15.2 server-side RBAC).
///
/// RBAC mirrors <see cref="GetIncidentEvidence.GetIncidentEvidenceQuery"/>:
///   - Reporters may only fetch files attached to their OWN reports.
///   - All other roles (Approver / Resolver / Governance / Administrator)
///     may fetch any incident's evidence.
///
/// The handler returns <c>null</c> when the row is missing or the object
/// store returns null (missing object) so the controller can map that to a
/// clean HTTP 404. Storage I/O failures are wrapped in
/// <see cref="Storage.StorageUnavailableException"/> for HTTP 502.
/// </summary>
public sealed record GetIncidentEvidenceFileQuery(string Reference, Guid EvidenceId)
    : IRequest<IncidentEvidenceFileResult?>;

public sealed record IncidentEvidenceFileResult(
    Stream Content,
    string FileName,
    string ContentType,
    long SizeBytes);

public sealed class GetIncidentEvidenceFileQueryHandler
    : IRequestHandler<GetIncidentEvidenceFileQuery, IncidentEvidenceFileResult?>
{
    private readonly IIncidentRepository _incidents;
    private readonly IFileStorageService _storage;
    private readonly ICurrentUserService _currentUser;

    public GetIncidentEvidenceFileQueryHandler(
        IIncidentRepository incidents,
        IFileStorageService storage,
        ICurrentUserService currentUser)
    {
        _incidents = incidents;
        _storage = storage;
        _currentUser = currentUser;
    }

    public async Task<IncidentEvidenceFileResult?> Handle(
        GetIncidentEvidenceFileQuery request,
        CancellationToken cancellationToken)
    {
        var incident = await _incidents.GetByReferenceAsync(request.Reference, cancellationToken);
        if (incident is null) return null;

        // PRD §15.2 — Reporter-scope guard.
        if (IsReporterScope())
        {
            var userId = _currentUser.UserId;
            if (userId is null)
                throw new UnauthorizedAccessException("Authenticated user context is required.");

            var owned = await _incidents.IsOwnedByAsync(request.Reference, userId.Value, cancellationToken);
            if (!owned)
            {
                throw new UnauthorizedAccessException(
                    "You do not have permission to view this incident's evidence.");
            }
        }

        // Resolve the metadata row, scoped to the incident so a caller cannot
        // guess a random evidenceId belonging to another incident.
        var files = await _incidents.ListEvidenceFilesAsync(incident.Id, cancellationToken);
        var file = files.FirstOrDefault(f => f.Id == request.EvidenceId);
        if (file is null) return null;

        var stream = await _storage.DownloadAsync(file.StorageKey, cancellationToken);
        if (stream is null) return null;

        return new IncidentEvidenceFileResult(
            Content: stream,
            FileName: file.FileName,
            ContentType: string.IsNullOrWhiteSpace(file.ContentType)
                ? "application/octet-stream"
                : file.ContentType,
            SizeBytes: file.SizeBytes);
    }

    private bool IsReporterScope() => _currentUser.Roles.Any(r =>
        string.Equals(r, Admin.RoleNames.Reporter, StringComparison.Ordinal));
}