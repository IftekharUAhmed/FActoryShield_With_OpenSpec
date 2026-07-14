using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Incidents.Dtos;

/// <summary>
/// Read-model projection for an evidence file attached to an incident
/// (PRD §17 — Evidence). Returned by
/// <c>GET /api/v1/incidents/{reference}/evidence</c> so the Attachments tab
/// can render a gallery (image thumbnails + document icons + a download
/// action) without having to call N download endpoints up-front.
///
/// The bytes themselves are served by
/// <c>GET /api/v1/incidents/{reference}/evidence/{evidenceId}</c> with the
/// proper <c>Content-Type</c> so a browser can render an &lt;img&gt; directly
/// against the same authenticated endpoint.
/// </summary>
public sealed record EvidenceFileDto(
    Guid EvidenceId,
    string FileName,
    string ContentType,
    long SizeBytes,
    string ContentHashSha256,
    EvidenceVisibility Visibility,
    EvidenceUploadStatus UploadStatus,
    MalwareScanStatus ScanStatus,
    Guid? UploadedById,
    DateTime CreatedAtUtc,
    DateTime? ValidatedAtUtc);