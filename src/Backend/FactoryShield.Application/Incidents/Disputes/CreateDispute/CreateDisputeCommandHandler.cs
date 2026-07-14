using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Admin;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Incidents.Disputes.CreateDispute;

/// <summary>
/// Opens a stakeholder dispute against an incident (PRD §8.4 GOV-04). The
/// dispute lifecycle is append-only from the caller's perspective: this
/// command creates a new row in <c>disputes</c> with status
/// <see cref="DisputeStatus.Opened"/> and emits a
/// <see cref="TimelineEventType.DisputeOpened"/> audit event atomically.
///
/// RBAC:
///   - Reporter callers may only dispute incidents they themselves
///     submitted (REP-05 / §15.2).
///   - Any authenticated participant in the workflow can open a dispute
///     (PRD §8.4 — "any participant in the workflow").
/// </summary>
public sealed class CreateDisputeCommandHandler
    : IRequestHandler<CreateDisputeCommand, CreateDisputeResult>
{
    private readonly IIncidentRepository _incidents;
    private readonly ICurrentUserService _currentUser;
    private readonly ILogger<CreateDisputeCommandHandler> _logger;

    public CreateDisputeCommandHandler(
        IIncidentRepository incidents,
        ICurrentUserService currentUser,
        ILogger<CreateDisputeCommandHandler> logger)
    {
        _incidents = incidents;
        _currentUser = currentUser;
        _logger = logger;
    }

    public async Task<CreateDisputeResult> Handle(
        CreateDisputeCommand request,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        var userId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Authenticated user context is required.");

        var incident = await _incidents.GetByReferenceAsync(request.Reference, cancellationToken)
            ?? throw new KeyNotFoundException($"Incident '{request.Reference}' not found.");

        // Reporter ownership guard (PRD REP-05 / §15.2).
        if (_currentUser.Roles.Contains(RoleNames.Reporter, StringComparer.OrdinalIgnoreCase) &&
            !_currentUser.Roles.Contains(RoleNames.Administrator, StringComparer.OrdinalIgnoreCase))
        {
            var owned = await _incidents.IsOwnedByAsync(request.Reference, userId, cancellationToken);
            if (!owned)
            {
                throw new UnauthorizedAccessException(
                    "You do not have permission to dispute this incident.");
            }
        }

        var dispute = new Dispute(
            incidentId: incident.Id,
            raisedById: userId,
            target: request.Target,
            reason: request.Reason);

        await _incidents.AddDisputeAsync(dispute, cancellationToken);

        var timeline = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.DisputeOpened,
            actorId: userId,
            occurredAtUtc: dispute.CreatedAtUtc,
            relatedEntityId: dispute.Id,
            summary: $"Dispute opened against {request.Target}.");

        await _incidents.AddTimelineEventAsync(timeline, cancellationToken);
        await _incidents.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Dispute {DisputeId} opened on {Reference} by {UserId} (target={Target}).",
            dispute.Id, incident.Reference, userId, request.Target);

        return new CreateDisputeResult(
            DisputeId: dispute.Id,
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Status: dispute.Status,
            CreatedAtUtc: dispute.CreatedAtUtc);
    }
}