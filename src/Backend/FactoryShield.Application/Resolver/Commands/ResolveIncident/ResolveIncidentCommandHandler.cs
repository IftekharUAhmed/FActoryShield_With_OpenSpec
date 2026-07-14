using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Notifications;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Admin;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Resolver.Commands.ResolveIncident;

/// <summary>
/// Resolve an incident (PRD RES-07). Emits the
/// <see cref="TimelineEventType.IncidentResolved"/> event. Optional resolution
/// note is captured as the timeline summary so audit can show the rationale.
/// </summary>
public sealed class ResolveIncidentCommandHandler
    : IRequestHandler<ResolveIncidentCommand, ResolveIncidentResult>
{
    private readonly IIncidentRepository _incidentRepository;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDateTime _clock;
    private readonly INotificationBroadcaster _broadcaster;
    private readonly ILogger<ResolveIncidentCommandHandler> _logger;

    public ResolveIncidentCommandHandler(
        IIncidentRepository incidentRepository,
        ICurrentUserService currentUserService,
        IDateTime clock,
        INotificationBroadcaster broadcaster,
        ILogger<ResolveIncidentCommandHandler> logger)
    {
        _incidentRepository = incidentRepository;
        _currentUserService = currentUserService;
        _clock = clock;
        _broadcaster = broadcaster;
        _logger = logger;
    }

    public async Task<ResolveIncidentResult> Handle(
        ResolveIncidentCommand request,
        CancellationToken cancellationToken)
    {
        var resolverId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException(
                "Authenticated resolver context is required to resolve an incident.");

        var incident = await _incidentRepository.GetByReferenceAsync(request.Reference, cancellationToken)
            ?? throw new KeyNotFoundException(
                $"Incident {request.Reference} was not found.");

        // Higher-authority intervention (PRD §8.4 GOV-05 / §8.3 RES-08):
        // Administrators may step in to resolve an Escalated incident that the
        // original Resolver could not close. For all other callers we still
        // enforce the strict "only the assigned resolver may resolve" rule.
        var isAdminOverride = incident.Status == IncidentStatus.Escalated
            && _currentUserService.Roles.Any(r =>
                string.Equals(r, RoleNames.Administrator, StringComparison.Ordinal));

        if (!isAdminOverride &&
            (incident.ResolverId is null || incident.ResolverId != resolverId))
        {
            throw new UnauthorizedAccessException(
                $"Incident {request.Reference} is not assigned to the current resolver.");
        }

        if (incident.Status is IncidentStatus.Resolved
            or IncidentStatus.Closed
            or IncidentStatus.Rejected)
        {
            throw new InvalidOperationException(
                $"Incident {request.Reference} cannot be resolved in status {incident.Status}.");
        }

        // PRD RES-07 prerequisite — investigation must exist before resolution.
        // For the Admin override path (Escalated), the original Resolver's
        // investigation is the authoritative record, so we honour it as-is.
        var investigation = await _incidentRepository.GetInvestigationAsync(incident.Id, cancellationToken);
        if (investigation is null && !isAdminOverride)
        {
            throw new InvalidOperationException(
                $"Investigation must be saved before incident {request.Reference} can be resolved.");
        }

        var beforeState = $"status:{incident.Status}";
        var now = _clock.UtcNow;

        incident.ChangeStatus(IncidentStatus.Resolved);

        var timelineEvent = new TimelineEvent(
            incidentId: incident.Id,
            eventType: TimelineEventType.IncidentResolved,
            actorId: resolverId,
            occurredAtUtc: now,
            beforeState: beforeState,
            afterState: $"status:{IncidentStatus.Resolved};resolver:{resolverId}",
            relatedEntityId: incident.Id,
            summary: string.IsNullOrWhiteSpace(request.ResolutionNote)
                ? "Incident resolved."
                : $"Incident resolved. Note: {request.ResolutionNote.Trim()}");

        await _incidentRepository.AddTimelineEventAsync(timelineEvent, cancellationToken);
        await _incidentRepository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Resolver {ResolverId} resolved incident {Reference}.",
            resolverId, request.Reference);

        // Real-time push (PRD §14). Submitter sees resolution, the original
        // approver (if any) gets the same event, governance counters tick,
        // and the entire ops feed sees a Resolved incident immediately.
        await TryBroadcastResolvedAsync(incident, resolverId, request.ResolutionNote, cancellationToken);

        return new ResolveIncidentResult(
            IncidentId: incident.Id,
            Reference: incident.Reference,
            Status: incident.Status,
            ResolverId: resolverId,
            ResolvedAtUtc: now);
    }

    private async Task TryBroadcastResolvedAsync(
        Incident incident,
        Guid resolverId,
        string? resolutionNote,
        CancellationToken cancellationToken)
    {
        try
        {
            var targeted = new List<Guid>(capacity: 3);
            if (incident.SubmitterId != Guid.Empty) targeted.Add(incident.SubmitterId);
            if (incident.ApproverId is { } aid && aid != Guid.Empty) targeted.Add(aid);
            targeted.Add(resolverId);

            var audience = new NotificationAudience(
                UserIds: targeted.Distinct().ToArray(),
                Roles: new[] { RoleNames.GovernanceOrAdmin });

            var title = $"Incident {incident.Reference} resolved";
            var body = string.IsNullOrWhiteSpace(resolutionNote)
                ? $"Incident {incident.Reference} has been resolved."
                : $"Incident {incident.Reference} resolved. Note: {resolutionNote.Trim()}";

            await _broadcaster.BroadcastAsync(
                audience,
                NotificationKind.IncidentResolved,
                NotificationSeverity.Important,
                title,
                body,
                incidentReference: incident.Reference,
                incidentId: incident.Id,
                metadata: new Dictionary<string, string>(StringComparer.Ordinal)
                {
                    ["resolverId"] = resolverId.ToString("N"),
                    ["status"] = incident.Status.ToString(),
                },
                cancellationToken: cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to push incident-resolved notification for {Reference}.",
                incident.Reference);
        }
    }
}