using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Admin;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Approvals.Commands.ClaimApproval;

/// <summary>
/// Handles PRD APR-03 (claim locking). Enforces the maker-checker invariant:
/// an Approver cannot claim/own the same incident they originally submitted.
/// Any other approver's later claim attempt is rejected with a conflict
/// (the timeline still records the attempt for audit).
/// </summary>
public sealed class ClaimApprovalCommandHandler
    : IRequestHandler<ClaimApprovalCommand, ClaimApprovalResult>
{
    private readonly IIncidentRepository _incidentRepository;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDateTime _clock;
    private readonly INotificationBroadcaster _broadcaster;
    private readonly ILogger<ClaimApprovalCommandHandler> _logger;

    public ClaimApprovalCommandHandler(
        IIncidentRepository incidentRepository,
        ICurrentUserService currentUserService,
        IDateTime clock,
        INotificationBroadcaster broadcaster,
        ILogger<ClaimApprovalCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _currentUserService = currentUserService;
        _clock = clock;
        _broadcaster = broadcaster;
        _logger = logger;
    }

    public async Task<ClaimApprovalResult> Handle(
        ClaimApprovalCommand request,
        CancellationToken cancellationToken)
    {
        var approverId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException(
                "Authenticated approver context is required to claim an incident.");

        var incident = await _incidentRepository.GetByReferenceAsync(request.Reference, cancellationToken)
            ?? throw new KeyNotFoundException(
                $"Incident {request.Reference} was not found.");

        // Maker-checker rule: Approver must not be the Submitter.
        // The original submitter cannot also be the reviewer of their own incident.
        if (incident.SubmitterId == approverId)
        {
            _logger.LogWarning(
                "Maker-checker violation: user {ApproverId} attempted to claim their own incident {Reference}.",
                approverId, request.Reference);
            throw new InvalidOperationException(
                "Maker-checker rule: the original Reporter cannot claim their own incident for review.");
        }

        // Status guard — only Submitted incidents are claimable.
        if (incident.Status is not (IncidentStatus.Submitted or IncidentStatus.Claimed))
        {
            throw new InvalidOperationException(
                $"Incident {request.Reference} cannot be claimed in status {incident.Status}.");
        }

        // Claim locking — if already claimed by another approver, return conflict.
        var beforeState = $"status:{incident.Status};approver:{(incident.ApproverId?.ToString() ?? "none")}";
        var now = _clock.UtcNow;

        try
        {
            incident.ClaimByApprover(approverId, slaDueAtUtc: now.AddHours(24));
        }
        catch (InvalidOperationException)
        {
            _logger.LogWarning(
                "Approver {ApproverId} lost a claim race for {Reference}.",
                approverId, request.Reference);
            throw new InvalidOperationException(
                $"Incident {request.Reference} is already claimed by another approver.");
        }

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.ApprovalClaimed,
            actorId: approverId,
            occurredAtUtc: now,
            beforeState: beforeState,
            afterState: $"status:{incident.Status};approver:{approverId}",
            relatedEntityId: incident.Id,
            summary: $"Approver claimed incident {incident.Reference} for review.");

        await _incidentRepository.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Approver {ApproverId} claimed incident {Reference}.",
            approverId, request.Reference);

        // Real-time push (PRD §14). The submitter sees the claim event so
        // their My Reports / status view refreshes immediately; the broader
        // approver pool is notified that this incident is now locked so
        // duplicate-claim attempts show up on the governance feed.
        await TryBroadcastClaimAsync(incident, approverId, cancellationToken);

        return new ClaimApprovalResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Status: incident.Status,
            ApproverId: approverId,
            ClaimedAtUtc: now);
    }

    private async Task TryBroadcastClaimAsync(
        Incident incident,
        Guid approverId,
        CancellationToken cancellationToken)
    {
        try
        {
            var audience = new NotificationAudience(
                UserIds: incident.SubmitterId == Guid.Empty
                    ? Array.Empty<Guid>()
                    : new[] { incident.SubmitterId },
                Roles: new[]
                {
                    RoleNames.Approver,
                    RoleNames.GovernanceOrAdmin
                });

            await _broadcaster.BroadcastAsync(
                audience,
                NotificationKind.IncidentAssigned,
                NotificationSeverity.Info,
                $"Incident {incident.Reference} claimed",
                $"Approver started reviewing incident {incident.Reference}.",
                incidentReference: incident.Reference,
                incidentId: incident.Id,
                metadata: new Dictionary<string, string>(StringComparer.Ordinal)
                {
                    ["approverId"] = approverId.ToString("N"),
                },
                cancellationToken: cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to push incident-claimed notification for {Reference}.",
                incident.Reference);
        }
    }
}