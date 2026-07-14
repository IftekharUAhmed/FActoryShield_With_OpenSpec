using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Incidents.Dtos;

/// <summary>
/// Read-model projection for an <see cref="Domain.Entities.IncidentComment"/>
/// returned by <c>GET /api/v1/incidents/{reference}/comments</c>. The DTO is
/// decoupled from the entity so we can layer visibility filtering, author
/// projection, and reply grouping at the handler boundary without leaking
/// the append-only entity surface to the wire.
/// </summary>
public sealed record IncidentCommentDto(
    Guid CommentId,
    Guid IncidentId,
    string Reference,
    Guid AuthorId,
    string? AuthorDisplayName,
    string Body,
    CommentVisibility Visibility,
    DateTime CreatedAtUtc,
    Guid? ParentCommentId);

/// <summary>
/// Container response for the comments list endpoint. Mirrors
/// <see cref="EvidenceFileDto"/>'s shape so the frontend gallery component
/// can render either surface uniformly.
/// </summary>
public sealed record IncidentCommentsResult(
    Guid IncidentId,
    string Reference,
    IReadOnlyList<IncidentCommentDto> Comments);