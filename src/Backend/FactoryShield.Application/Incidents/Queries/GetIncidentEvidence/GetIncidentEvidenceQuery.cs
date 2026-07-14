using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Incidents.Dtos;
using MediatR;

namespace FactoryShield.Application.Incidents.Queries.GetIncidentEvidence;

/// <summary>
/// Returns the metadata for every evidence file attached to an incident
/// (PRD §8.2 APR-04 "Detail review", §8.3 RES-02 "Incident context"). The
/// bytes are NOT inlined — the gallery calls
/// <c>GET /api/v1/incidents/{reference}/evidence/{evidenceId}</c> per row to
/// fetch the actual stream.
///
/// RBAC:
///   - Reporter callers MUST be the original submitter of the incident.
///     The handler enforces the same ownership rule as the detail endpoint.
///   - All other roles (Approver / Resolver / Governance / Administrator)
///     may read any incident's evidence metadata.
/// </summary>
public sealed record GetIncidentEvidenceQuery(string Reference) : IRequest<IncidentEvidenceResult?>;

public sealed record IncidentEvidenceResult(
    Guid IncidentId,
    string Reference,
    IReadOnlyList<EvidenceFileDto> Files);

public sealed class GetIncidentEvidenceQueryHandler
    : IRequestHandler<GetIncidentEvidenceQuery, IncidentEvidenceResult?>
{
    private readonly IIncidentRepository _incidents;
    private readonly ICurrentUserService _currentUser;

    public GetIncidentEvidenceQueryHandler(
        IIncidentRepository incidents,
        ICurrentUserService currentUser)
    {
        _incidents = incidents;
        _currentUser = currentUser;
    }

    public async Task<IncidentEvidenceResult?> Handle(
        GetIncidentEvidenceQuery request,
        CancellationToken cancellationToken)
    {
        var incident = await _incidents.GetByReferenceAsync(request.Reference, cancellationToken);
        if (incident is null) return null;

        // PRD §15.2 / REP-05 — Reporter-scope guard mirrors GetByReference.
        // Without this a reporter could enumerate evidence attached to other
        // reporters' reports simply by sharing a URL.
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

        var files = await _incidents.ListEvidenceFilesAsync(incident.Id, cancellationToken);

        var projected = files
            .Select(f => new EvidenceFileDto(
                EvidenceId: f.Id,
                FileName: f.FileName,
                ContentType: f.ContentType,
                SizeBytes: f.SizeBytes,
                ContentHashSha256: f.ContentHashSha256,
                Visibility: f.Visibility,
                UploadStatus: f.UploadStatus,
                ScanStatus: f.ScanStatus,
                UploadedById: f.UploadedById,
                CreatedAtUtc: f.CreatedAtUtc,
                ValidatedAtUtc: f.ValidatedAtUtc))
            .ToList();

        return new IncidentEvidenceResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Files: projected);
    }

    private bool IsReporterScope() => _currentUser.Roles.Any(r =>
        string.Equals(r, Admin.RoleNames.Reporter, StringComparison.Ordinal));
}