using FactoryShield.Application.Abstractions.Persistence;
using MediatR;

namespace FactoryShield.Application.Approvals.Queries.GetApproverSummary;

/// <summary>
/// Aggregated Approver-scoped counters driving the Figma Home KPI strip,
/// sidebar tiles, and "My Performance" widget (PRD APR-HOME / SPEC §7).
/// All values are server-computed — the projection queries the canonical
/// Incident + TimelineEvent tables so a fresh install reports zeros, not
/// nulls. The handler is intentionally read-only.
/// </summary>
public sealed record GetApproverSummaryQuery(Guid ApproverId)
    : IRequest<ApproverSummaryProjection>;

public sealed class GetApproverSummaryQueryHandler
    : IRequestHandler<GetApproverSummaryQuery, ApproverSummaryProjection>
{
    private readonly IIncidentRepository _repository;

    public GetApproverSummaryQueryHandler(IIncidentRepository repository)
    {
        _repository = repository;
    }

    public async Task<ApproverSummaryProjection> Handle(
        GetApproverSummaryQuery request,
        CancellationToken cancellationToken)
    {
        return await _repository.GetApproverSummaryAsync(
            request.ApproverId, cancellationToken);
    }
}
