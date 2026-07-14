using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Admin;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Incidents.Comments.AddComment;

/// <summary>
/// Append-only write path for incident comments (PRD §10.3, §8.5, §10.4).
///
/// Visibility enforcement:
///   - Public: any authenticated participant in the incident's workflow
///     may post (Reporters only on their own reports — see ownership
///     guard below; Operations Staff on any incident).
///   - Internal: Operations Staff (Approver / Resolver / Governance /
///     Administrator) only. The handler downgrades an Internal request
///     from a non-staff caller to Public.
///   - Restricted: Monitoring Governance / Administrator only. Downgraded
///     to Internal when posted by an Operations Staff caller without
///     governance rights, and to Public for Reporters.
///
/// The handler also enforces:
///   - Reporter ownership (REP-05 / §15.2) — Reporters can only comment on
///     incidents they themselves submitted.
///   - Append-only audit — every successful AddComment emits a
///     <see cref="TimelineEventType.CommentAdded"/> event in the same
///     transaction so the timeline reflects the conversation atomically.
/// </summary>
public sealed class AddCommentCommandHandler
    : IRequestHandler<AddCommentCommand, AddCommentResult>
{
    private readonly IIncidentRepository _incidents;
    private readonly ICurrentUserService _currentUser;
    private readonly ILogger<AddCommentCommandHandler> _logger;

    public AddCommentCommandHandler(
        IIncidentRepository incidents,
        ICurrentUserService currentUser,
        ILogger<AddCommentCommandHandler> logger)
    {
        _incidents = incidents;
        _currentUser = currentUser;
        _logger = logger;
    }

    public async Task<AddCommentResult> Handle(
        AddCommentCommand request,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        var userId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Authenticated user context is required.");

        var incident = await _incidents.GetByReferenceAsync(request.Reference, cancellationToken)
            ?? throw new KeyNotFoundException($"Incident '{request.Reference}' not found.");

        // PRD §15.2 / REP-05 — Reporters may only post on their own incidents.
        if (_currentUser.Roles.Contains(RoleNames.Reporter, StringComparer.OrdinalIgnoreCase) &&
            !_currentUser.Roles.Contains(RoleNames.Administrator, StringComparer.OrdinalIgnoreCase))
        {
            var owned = await _incidents.IsOwnedByAsync(request.Reference, userId, cancellationToken);
            if (!owned)
            {
                throw new UnauthorizedAccessException(
                    "You do not have permission to comment on this incident.");
            }
        }

        var effectiveVisibility = ResolveEffectiveVisibility(request.Visibility);

        var comment = new IncidentComment(
            incidentId: incident.Id,
            authorId: userId,
            body: request.Body,
            visibility: effectiveVisibility,
            parentCommentId: request.ParentCommentId);

        await _incidents.AddCommentAsync(comment, cancellationToken);

        // Append-only audit (PRD §10.4): every successful comment produces a
        // matching timeline event in the same save so the timeline stays
        // consistent with the comment stream. Visibility is encoded into
        // the summary so the GOV-01 timeline can render the scope at a
        // glance without a JOIN.
        var timeline = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.CommentAdded,
            actorId: userId,
            occurredAtUtc: comment.CreatedAtUtc,
            relatedEntityId: comment.Id,
            summary: $"Comment added ({effectiveVisibility}).");

        await _incidents.AddTimelineEventAsync(timeline, cancellationToken);
        await _incidents.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Comment {CommentId} appended to incident {Reference} by {AuthorId} (visibility={Visibility}).",
            comment.Id, incident.Reference, userId, effectiveVisibility);

        return new AddCommentResult(
            CommentId: comment.Id,
            IncidentId: incident.Id,
            Reference: incident.Reference,
            CreatedAtUtc: comment.CreatedAtUtc,
            Visibility: effectiveVisibility);
    }

    /// <summary>
    /// Enforces server-side RBAC on the visibility scope (PRD §8.5). The
    /// requested visibility may be DOWNGRADED, never escalated beyond the
    /// caller's role.
    /// </summary>
    private CommentVisibility ResolveEffectiveVisibility(CommentVisibility requested)
    {
        var isGovernance = _currentUser.Roles.Contains(RoleNames.MonitoringGovernance, StringComparer.OrdinalIgnoreCase)
                           || _currentUser.Roles.Contains(RoleNames.Administrator, StringComparer.OrdinalIgnoreCase);

        if (isGovernance) return requested;

        var isOperationsStaff = _currentUser.Roles.Contains(RoleNames.Approver, StringComparer.OrdinalIgnoreCase)
                                || _currentUser.Roles.Contains(RoleNames.Resolver, StringComparer.OrdinalIgnoreCase);

        if (isOperationsStaff)
        {
            // Operations Staff can write Public + Internal, but not Restricted.
            return requested == CommentVisibility.Restricted
                ? CommentVisibility.Internal
                : requested;
        }

        // Reporters — Public only. Anything else collapses to Public.
        return requested == CommentVisibility.Public
            ? CommentVisibility.Public
            : CommentVisibility.Public;
    }
}