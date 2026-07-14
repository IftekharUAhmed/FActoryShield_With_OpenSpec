using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Approvals.Dtos;
using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Approvals.Queries.GetPendingApprovals;

/// <summary>
/// Approver Pending Queue (PRD APR-01). Returns Submitted and Claimed
/// incidents sorted by SLA criticality, severity, and age. When
/// <paramref name="ApproverId"/> is supplied, the Claimed bucket is filtered
/// to incidents owned by that approver so the queue never shows another
/// approver's claimed work.
///
/// Display strings (factory / department / line / claim owner display
/// name) are pre-joined here so the queue renders in a single round-trip
/// without a per-row N+1 lookup. SLA progress percent is computed at
/// projection time using server UTC.
/// </summary>
public sealed record GetPendingApprovalsQuery(
    Guid? ApproverId,
    int Skip,
    int Take) : IRequest<IReadOnlyList<ApprovalQueueItem>>;

public sealed class GetPendingApprovalsQueryHandler
    : IRequestHandler<GetPendingApprovalsQuery, IReadOnlyList<ApprovalQueueItem>>
{
    private static readonly IncidentStatus[] QueueStatuses =
    {
        IncidentStatus.Submitted,
        IncidentStatus.Claimed
    };

    private readonly IIncidentRepository _repository;
    private readonly IDateTime _clock;

    public GetPendingApprovalsQueryHandler(
        IIncidentRepository repository,
        IDateTime clock)
    {
        _repository = repository;
        _clock = clock;
    }

    public async Task<IReadOnlyList<ApprovalQueueItem>> Handle(
        GetPendingApprovalsQuery request,
        CancellationToken cancellationToken)
    {
        var take = Math.Clamp(request.Take, 1, 200);
        var skip = Math.Max(0, request.Skip);

        var incidents = await _repository.ListByStatusesWithLookupsAsync(
            QueueStatuses, skip, take, cancellationToken);

        var now = _clock.UtcNow;

        return incidents
            .Where(i => i.Status != IncidentStatus.Claimed
                        || request.ApproverId is null
                        || i.ApproverId == request.ApproverId)
            .Select(i =>
            {
                // SLA progress percent — clamped to [0..100]; 0 when no
                // due time set. We approximate "elapsed" by
                // (now - submitted) / (due - submitted) so an incident
                // already overdue reports 100%.
                int? elapsed = null;
                if (i.SlaDueAtUtc is { } due && i.SubmittedAtUtc < due)
                {
                    var total = (due - i.SubmittedAtUtc).TotalSeconds;
                    var passed = (now - i.SubmittedAtUtc).TotalSeconds;
                    if (total > 0)
                    {
                        var pct = (int)Math.Round(Math.Clamp(passed / total * 100d, 0d, 100d));
                        elapsed = pct;
                    }
                }

                int? remaining = null;
                if (i.SlaDueAtUtc is { } d2)
                {
                    var diffMin = (int)Math.Round((d2 - now).TotalMinutes);
                    remaining = diffMin;
                }

                var ageMin = (int)Math.Max(0, Math.Round((now - i.SubmittedAtUtc).TotalMinutes));

                return new ApprovalQueueItem(
                    i.Id,
                    i.Reference,
                    i.Category,
                    i.Severity,
                    i.Status,
                    i.SlaStage,
                    i.SlaDueAtUtc,
                    i.FactoryId,
                    i.FactoryName,
                    i.DepartmentId,
                    i.DepartmentName,
                    i.LineName,
                    i.Description,
                    i.ObservedAtUtc,
                    i.SubmittedAtUtc,
                    IsClaimed: i.Status == IncidentStatus.Claimed,
                    ClaimedByApproverId: i.ApproverId,
                    ClaimedByApproverName: i.ApproverDisplayName,
                    ClaimedAtUtc: i.ApproverClaimedAtUtc,
                    SlaElapsedPercent: elapsed,
                    AgeMinutes: ageMin,
                    SlaRemainingMinutes: remaining);
            })
            .ToList();
    }
}