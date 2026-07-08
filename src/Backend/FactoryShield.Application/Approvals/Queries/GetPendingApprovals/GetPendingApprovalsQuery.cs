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

    private readonly Abstractions.Persistence.IIncidentRepository _repository;

    public GetPendingApprovalsQueryHandler(
        Abstractions.Persistence.IIncidentRepository repository) => _repository = repository;

    public async Task<IReadOnlyList<ApprovalQueueItem>> Handle(
        GetPendingApprovalsQuery request,
        CancellationToken cancellationToken)
    {
        var take = Math.Clamp(request.Take, 1, 200);
        var skip = Math.Max(0, request.Skip);

        var incidents = await _repository.ListByStatusesAsync(QueueStatuses, skip, take, cancellationToken);

        return incidents
            .Where(i => i.Status != IncidentStatus.Claimed
                        || request.ApproverId is null
                        || i.ApproverId == request.ApproverId)
            .Select(i => new ApprovalQueueItem(
                i.Id,
                i.Reference,
                i.Category,
                i.Severity,
                i.Status,
                i.SlaStage,
                i.SlaDueAtUtc,
                i.FactoryId,
                i.DepartmentId,
                i.Description,
                i.ObservedAtUtc,
                i.SubmittedAtUtc,
                IsClaimed: i.Status == IncidentStatus.Claimed,
                ClaimedByApproverId: i.ApproverId))
            .ToList();
    }
}