using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Incidents.Dtos;
using FactoryShield.Application.Admin;
using MediatR;

namespace FactoryShield.Application.Incidents.Disputes.GetIncidentDisputes;

/// <summary>
/// Returns the dispute list for an incident (PRD §8.4 GOV-04). The list
/// is read-only — Governance decides disputes through a separate API path.
///
/// RBAC:
///   - Reporters may only see disputes on incidents they themselves
///     submitted (REP-05 / §15.2).
///   - All other roles see every dispute on the incident.
/// </summary>
public sealed record GetIncidentDisputesQuery(string Reference) : IRequest<IncidentDisputesResult?>;

public sealed class GetIncidentDisputesQueryHandler
    : IRequestHandler<GetIncidentDisputesQuery, IncidentDisputesResult?>
{
    private readonly IIncidentRepository _incidents;
    private readonly ICurrentUserService _currentUser;

    public GetIncidentDisputesQueryHandler(
        IIncidentRepository incidents,
        ICurrentUserService currentUser)
    {
        _incidents = incidents;
        _currentUser = currentUser;
    }

    public async Task<IncidentDisputesResult?> Handle(
        GetIncidentDisputesQuery request,
        CancellationToken cancellationToken)
    {
        var incident = await _incidents.GetByReferenceAsync(request.Reference, cancellationToken);
        if (incident is null) return null;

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
                    "You do not have permission to view this incident's disputes.");
            }
        }

        var disputes = await _incidents.ListDisputesAsync(incident.Id, cancellationToken);

        var projected = disputes
            .Select(d => new DisputeDto(
                DisputeId: d.Id,
                IncidentId: incident.Id,
                Reference: incident.Reference,
                RaisedById: d.RaisedById,
                RaisedByDisplayName: null,
                Target: d.Target,
                Reason: d.Reason,
                Status: d.Status,
                DecisionNote: d.DecisionNote,
                DecidedById: d.DecidedById,
                DecidedByDisplayName: null,
                DecidedAtUtc: d.DecidedAtUtc,
                CreatedAtUtc: d.CreatedAtUtc,
                UpdatedAtUtc: d.UpdatedAtUtc))
            .ToList();

        return new IncidentDisputesResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Disputes: projected);
    }
}