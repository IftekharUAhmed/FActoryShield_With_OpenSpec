using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Admin;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Approvals.Commands.ApproveApproval;

/// <summary>
/// Approve + Resolver Assignment (PRD APR-05). Atomic with the matching
/// timeline events (<see cref="TimelineEventType.ApprovalApproved"/> and
/// <see cref="TimelineEventType.ResolverAssigned"/>).
/// </summary>
public sealed class ApproveApprovalCommandHandler
    : IRequestHandler<ApproveApprovalCommand, ApproveApprovalResult>
{
    private readonly IIncidentRepository _incidentRepository;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDateTime _clock;
    private readonly INotificationBroadcaster _broadcaster;
    private readonly ILogger<ApproveApprovalCommandHandler> _logger;

    public ApproveApprovalCommandHandler(
        IIncidentRepository incidentRepository,
        ICurrentUserService currentUserService,
        IDateTime clock,
        INotificationBroadcaster broadcaster,
        ILogger<ApproveApprovalCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _currentUserService = currentUserService;
        _clock = clock;
        _broadcaster = broadcaster;
        _logger = logger;
    }

    public async Task<ApproveApprovalResult> Handle(
        ApproveApprovalCommand request,
        CancellationToken cancellationToken)
    {
        var approverId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException(
                "Authenticated approver context is required to approve an incident.");

        var incident = await _incidentRepository.GetByReferenceAsync(request.Reference, cancellationToken)
            ?? throw new KeyNotFoundException(
                $"Incident {request.Reference} was not found.");

        // Maker-checker: Approver cannot be the original Submitter.
        if (incident.SubmitterId == approverId)
        {
            throw new InvalidOperationException(
                "Maker-checker rule: the original Reporter cannot approve their own incident.");
        }

        // Cannot re-resolve an approver who never claimed it.
        if (incident.ApproverId is null || incident.ApproverId != approverId)
        {
            throw new InvalidOperationException(
                $"Incident {request.Reference} must be claimed by the current approver before approval.");
        }

        if (incident.Status is not (IncidentStatus.Claimed or IncidentStatus.Submitted))
        {
            throw new InvalidOperationException(
                $"Incident {request.Reference} cannot be approved in status {incident.Status}.");
        }

        var beforeState = $"status:{incident.Status};resolver:{(incident.ResolverId?.ToString() ?? "none")}";
        var now = _clock.UtcNow;

        // Approval transition — Approve status is set first, then Resolver assignment
        // (which itself transitions to Assigned). Both transitions are emitted as
        // timeline events so audit shows the full state change sequence.
        incident.ChangeStatus(IncidentStatus.Approved);
        incident.AssignResolver(request.ResolverId, slaDueAtUtc: now.AddHours(48));

        var approvalEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.ApprovalApproved,
            actorId: approverId,
            occurredAtUtc: now,
            beforeState: beforeState,
            afterState: $"status:{IncidentStatus.Approved};approver:{approverId}",
            relatedEntityId: incident.Id,
            summary: BuildSummary(request.HandoffNote));

        var assignmentEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.ResolverAssigned,
            actorId: approverId,
            occurredAtUtc: now,
            beforeState: $"resolver:none",
            afterState: $"resolver:{request.ResolverId}",
            relatedEntityId: request.ResolverId,
            summary: $"Resolver {request.ResolverId} assigned.");

        await _incidentRepository.AddTimelineEventAsync(approvalEvent, cancellationToken);
        await _incidentRepository.AddTimelineEventAsync(assignmentEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Approver {ApproverId} approved incident {Reference} and assigned resolver {ResolverId}.",
            approverId, request.Reference, request.ResolverId);

        // Real-time push (PRD §14). The assigned Resolver gets a precise
        // per-user notification; the submitter is told their report is now
        // approved; governance sees the approval transition.
        await TryBroadcastApprovedAsync(incident, approverId, request.HandoffNote, cancellationToken);

        return new ApproveApprovalResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Status: incident.Status,
            ApproverId: approverId,
            ResolverId: request.ResolverId,
            DecidedAtUtc: now);
    }

    private async Task TryBroadcastApprovedAsync(
        Incident incident,
        Guid approverId,
        string? handoffNote,
        CancellationToken cancellationToken)
    {
        try
        {
            var targetedUserIds = new List<Guid>(capacity: 2);
            if (incident.ResolverId is { } rid && rid != Guid.Empty)
                targetedUserIds.Add(rid);
            if (incident.SubmitterId != Guid.Empty)
                targetedUserIds.Add(incident.SubmitterId);

            var audience = new NotificationAudience(
                UserIds: targetedUserIds.Distinct().ToArray(),
                Roles: new[] { RoleNames.GovernanceOrAdmin });

            var title = $"Incident {incident.Reference} approved";
            var body = string.IsNullOrWhiteSpace(handoffNote)
                ? $"Incident {incident.Reference} approved and assigned to a resolver."
                : $"Incident {incident.Reference} approved. Handoff: {handoffNote.Trim()}";

            await _broadcaster.BroadcastAsync(
                audience,
                NotificationKind.IncidentAssigned,
                NotificationSeverity.Important,
                title,
                body,
                incidentReference: incident.Reference,
                incidentId: incident.Id,
                metadata: new Dictionary<string, string>(StringComparer.Ordinal)
                {
                    ["approverId"] = approverId.ToString("N"),
                    ["resolverId"] = (incident.ResolverId?.ToString("N") ?? string.Empty),
                    ["status"] = incident.Status.ToString(),
                },
                cancellationToken: cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to push incident-approved notification for {Reference}.",
                incident.Reference);
        }
    }

    private static string BuildSummary(string? handoffNote) =>
        string.IsNullOrWhiteSpace(handoffNote)
            ? "Incident approved and Resolver assigned."
            : $"Incident approved. Handoff note: {handoffNote.Trim()}";
}