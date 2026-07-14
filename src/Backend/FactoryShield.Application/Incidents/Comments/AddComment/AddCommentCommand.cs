using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Incidents.Comments.AddComment;

/// <summary>
/// Append a comment to an incident's conversation thread (PRD §8.5 /
/// §10.3 Comments). Comments are append-only — the entity has no public
/// update / delete surface, so this command is the only write path.
///
/// Visibility scoping:
///   - <see cref="CommentVisibility.Public"/>     — visible to the reporter.
///   - <see cref="CommentVisibility.Internal"/>   — operations staff only.
///   - <see cref="CommentVisibility.Restricted"/> — Governance only.
///
/// The handler downgrades Restricted to Internal when the caller is not in
/// the Governance role so a misconfigured client never escalates beyond its
/// RBAC scope.
/// </summary>
public sealed record AddCommentCommand(
    string Reference,
    string Body,
    CommentVisibility Visibility,
    Guid? ParentCommentId = null) : IRequest<AddCommentResult>;

public sealed record AddCommentResult(
    Guid CommentId,
    Guid IncidentId,
    string Reference,
    DateTime CreatedAtUtc,
    CommentVisibility Visibility);