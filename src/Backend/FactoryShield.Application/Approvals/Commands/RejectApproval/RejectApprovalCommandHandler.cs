using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Admin;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Approvals.Commands.RejectApproval;

/// <summary>
/// Reject an incident with a mandatory reason (PRD APR-06). Reporter-visible
/// status becomes Rejected, the reason is captured in the timeline event.
/// </summary>
public sealed class RejectApprovalCommandHandler
    : IRequestHandler<RejectApprovalCommand, RejectApprovalResult>
{
    private readonly IIncidentRepository _incidentRepository;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDateTime _clock;
    private readonly INotificationBroadcaster _broadcaster;
    private readonly ILogger<RejectApprovalCommandHandler> _logger;

    public RejectApprovalCommandHandler(
        IIncidentRepository incidentRepository,
        ICurrentUserService currentUserService,
        IDateTime clock,
        INotificationBroadcaster broadcaster,
        ILogger<RejectApprovalCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _currentUserService = currentUserService;
        _clock = clock;
        _broadcaster = broadcaster;
        _logger = logger;
    }

    public async Task<RejectApprovalResult> Handle(
        RejectApprovalCommand request,
        CancellationToken cancellationToken)
    {
        var approverId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException(
                "Authenticated approver context is required to reject an incident.");

        var incident = await _incidentRepository.GetByReferenceAsync(request.Reference, cancellationToken)
            ?? throw new KeyNotFoundException(
                $"Incident {request.Reference} was not found.");

        // Maker-checker rule: Approver cannot reject their own submitted incident.
        if (incident.SubmitterId == approverId)
        {
            throw new InvalidOperationException(
                "Maker-checker rule: the original Reporter cannot reject their own incident.");
        }

        if (incident.ApproverId is null || incident.ApproverId != approverId)
        {
            throw new InvalidOperationException(
                $"Incident {request.Reference} must be claimed by the current approver before rejection.");
        }

        if (incident.Status is not (IncidentStatus.Claimed or IncidentStatus.Submitted))
        {
            throw new InvalidOperationException(
                $"Incident {request.Reference} cannot be rejected in status {incident.Status}.");
        }

        var beforeState = $"status:{incident.Status}";
        var now = _clock.UtcNow;

        incident.ChangeStatus(IncidentStatus.Rejected);

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.ApprovalRejected,
            actorId: approverId,
            occurredAtUtc: now,
            beforeState: beforeState,
            afterState: $"status:{IncidentStatus.Rejected};approver:{approverId}",
            relatedEntityId: incident.Id,
            summary: $"Rejected. Reason: {request.Reason.Trim()}");

        await _incidentRepository.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Approver {ApproverId} rejected incident {Reference}.",
            approverId, request.Reference);

        // Real-time push (PRD §14). The Reporter is the primary recipient —
        // their status view updates immediately so the dispute path becomes
        // actionable without a manual page refresh.
        await TryBroadcastRejectedAsync(incident, approverId, request.Reason, cancellationToken);

        return new RejectApprovalResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Status: incident.Status,
            ApproverId: approverId,
            Reason: request.Reason.Trim(),
            DecidedAtUtc: now);
    }

    private async Task TryBroadcastRejectedAsync(
        Incident incident,
        Guid approverId,
        string reason,
        CancellationToken cancellationToken)
    {
        try
        {
            var audience = new NotificationAudience(
                UserIds: incident.SubmitterId == Guid.Empty
                    ? Array.Empty<Guid>()
                    : new[] { incident.SubmitterId },
                Roles: new[] { RoleNames.GovernanceOrAdmin });

            await _broadcaster.BroadcastAsync(
                audience,
                NotificationKind.IncidentClosed, // reused — closure-like status flip; payload metadata carries the rejection context
                NotificationSeverity.Important,
                $"Incident {incident.Reference} rejected",
                $"Reason: {reason.Trim()}",
                incidentReference: incident.Reference,
                incidentId: incident.Id,
                metadata: new Dictionary<string, string>(StringComparer.Ordinal)
                {
                    ["approverId"] = approverId.ToString("N"),
                    ["reason"] = reason.Trim(),
                    ["status"] = incident.Status.ToString(),
                    ["decision"] = "rejected",
                },
                cancellationToken: cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to push incident-rejected notification for {Reference}.",
                incident.Reference);
        }
    }
}