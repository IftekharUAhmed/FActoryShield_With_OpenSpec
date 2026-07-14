using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Approvals.Commands.ReleaseApproval;

/// <summary>
/// Handles PRD APR-03 release path. The claiming approver voluntarily
/// returns an incident to the queue so a different approver can pick it
/// up. The original SLA due time is preserved so the next claimer inherits
/// the existing deadline; status reverts to Submitted and a TimelineEvent
/// of type <see cref="TimelineEventType.ApprovalReleased"/> is appended
/// for audit.
/// </summary>
public sealed class ReleaseApprovalCommandHandler
    : IRequestHandler<ReleaseApprovalCommand, ReleaseApprovalResult>
{
    private readonly IIncidentRepository _incidentRepository;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDateTime _clock;
    private readonly INotificationBroadcaster _broadcaster;
    private readonly ILogger<ReleaseApprovalCommandHandler> _logger;

    public ReleaseApprovalCommandHandler(
        IIncidentRepository incidentRepository,
        ICurrentUserService currentUserService,
        IDateTime clock,
        INotificationBroadcaster broadcaster,
        ILogger<ReleaseApprovalCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _currentUserService = currentUserService;
        _clock = clock;
        _broadcaster = broadcaster;
        _logger = logger;
    }

    public async Task<ReleaseApprovalResult> Handle(
        ReleaseApprovalCommand request,
        CancellationToken cancellationToken)
    {
        var approverId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException(
                "Authenticated approver context is required to release a claim.");

        // No child collections needed — write-path load (PRD §10.4).
        var incident = await _incidentRepository.GetByReferenceForUpdateAsync(
            request.Reference, cancellationToken)
            ?? throw new KeyNotFoundException(
                $"Incident {request.Reference} was not found.");

        if (incident.Status != IncidentStatus.Claimed)
        {
            throw new InvalidOperationException(
                $"Incident {request.Reference} is not currently claimed (status: {incident.Status}).");
        }

        if (incident.ApproverId != approverId)
        {
            _logger.LogWarning(
                "Approver {ApproverId} attempted to release an incident claimed by someone else: {Reference}.",
                approverId, request.Reference);
            throw new InvalidOperationException(
                "Only the claiming approver can release this incident.");
        }

        var beforeState = $"status:{incident.Status};approver:{incident.ApproverId}";
        var now = _clock.UtcNow;

        try
        {
            incident.ReleaseByApprover(approverId);
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(ex,
                "Failed to release claim for incident {Reference} by approver {ApproverId}.",
                request.Reference, approverId);
            throw;
        }

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.ApprovalReleased,
            actorId: approverId,
            occurredAtUtc: now,
            beforeState: beforeState,
            afterState: $"status:{incident.Status};approver:none",
            relatedEntityId: incident.Id,
            summary: $"Approver released incident {incident.Reference} back to the queue.");

        await _incidentRepository.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Approver {ApproverId} released incident {Reference}.",
            approverId, request.Reference);

        try
        {
            var audience = new NotificationAudience(
                UserIds: incident.SubmitterId == Guid.Empty
                    ? Array.Empty<Guid>()
                    : new[] { incident.SubmitterId },
                Roles: new[]
                {
                    FactoryShield.Application.Admin.RoleNames.Approver,
                    FactoryShield.Application.Admin.RoleNames.GovernanceOrAdmin
                });

            await _broadcaster.BroadcastAsync(
                audience,
                NotificationKind.IncidentUpdated,
                NotificationSeverity.Info,
                $"Incident {incident.Reference} released",
                $"Approver returned incident {incident.Reference} to the queue.",
                incidentReference: incident.Reference,
                incidentId: incident.Id,
                metadata: new Dictionary<string, string>(StringComparer.Ordinal)
                {
                    ["previousApproverId"] = approverId.ToString("N"),
                },
                cancellationToken: cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to push incident-released notification for {Reference}.",
                incident.Reference);
        }

        return new ReleaseApprovalResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Status: incident.Status,
            ReleasedAtUtc: now);
    }
}