using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Incidents.Dtos;
using FactoryShield.Application.Admin;
using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Incidents.Comments.GetIncidentComments;

/// <summary>
/// Returns the conversation thread for an incident (PRD §8.5 / §10.3
/// Comments). Visibility is filtered server-side based on the caller's
/// role:
///   - Reporter: Public only.
///   - Approver / Resolver / Governance / Administrator: Public + Internal
///     (+ Restricted for Governance / Admin).
/// </summary>
public sealed record GetIncidentCommentsQuery(string Reference) : IRequest<IncidentCommentsResult?>;

public sealed class GetIncidentCommentsQueryHandler
    : IRequestHandler<GetIncidentCommentsQuery, IncidentCommentsResult?>
{
    private readonly IIncidentRepository _incidents;
    private readonly ICurrentUserService _currentUser;

    public GetIncidentCommentsQueryHandler(
        IIncidentRepository incidents,
        ICurrentUserService currentUser)
    {
        _incidents = incidents;
        _currentUser = currentUser;
    }

    public async Task<IncidentCommentsResult?> Handle(
        GetIncidentCommentsQuery request,
        CancellationToken cancellationToken)
    {
        var incident = await _incidents.GetByReferenceAsync(request.Reference, cancellationToken);
        if (incident is null) return null;

        // Reporter ownership guard (REP-05 / §15.2) — same rule as the detail
        // endpoint: a Reporter cannot read another reporter's comments.
        if (_currentUser.Roles.Contains(RoleNames.Reporter, StringComparer.OrdinalIgnoreCase) &&
            !_currentUser.Roles.Contains(RoleNames.Administrator, StringComparer.OrdinalIgnoreCase))
        {
            var userId = _currentUser.UserId;
            if (userId is null)
                throw new UnauthorizedAccessException("Authenticated user context is required.");

            var owned = await _incidents.IsOwnedByAsync(request.Reference, userId.Value, cancellationToken);
            if (!owned)
            {
                throw new UnauthorizedAccessException(
                    "You do not have permission to view this incident's comments.");
            }
        }

        var comments = await _incidents.ListCommentsAsync(incident.Id, cancellationToken);
        var allowed = ResolveAllowedVisibilities();

        var projected = comments
            .Where(c => allowed.Contains(c.Visibility))
            .Select(c => new IncidentCommentDto(
                CommentId: c.Id,
                IncidentId: incident.Id,
                Reference: incident.Reference,
                AuthorId: c.AuthorId,
                AuthorDisplayName: null,
                Body: c.Body,
                Visibility: c.Visibility,
                CreatedAtUtc: c.CreatedAtUtc,
                ParentCommentId: c.ParentCommentId))
            .ToList();

        return new IncidentCommentsResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Comments: projected);
    }

    private HashSet<CommentVisibility> ResolveAllowedVisibilities()
    {
        if (_currentUser.Roles.Contains(RoleNames.Administrator, StringComparer.OrdinalIgnoreCase) ||
            _currentUser.Roles.Contains(RoleNames.MonitoringGovernance, StringComparer.OrdinalIgnoreCase))
        {
            return new HashSet<CommentVisibility>
            {
                CommentVisibility.Public,
                CommentVisibility.Internal,
                CommentVisibility.Restricted
            };
        }

        if (_currentUser.Roles.Contains(RoleNames.Approver, StringComparer.OrdinalIgnoreCase) ||
            _currentUser.Roles.Contains(RoleNames.Resolver, StringComparer.OrdinalIgnoreCase))
        {
            return new HashSet<CommentVisibility>
            {
                CommentVisibility.Public,
                CommentVisibility.Internal
            };
        }

        // Default — Reporter scope.
        return new HashSet<CommentVisibility>
        {
            CommentVisibility.Public
        };
    }
}