using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Approvals.Queries.GetDecisionHistory;

/// <summary>
/// Read-model projection for the Approver "My Decisions" tab
/// (APPROVER.md §7). One row per approve / reject outcome authored by
/// the current approver, joined with the incident's current status plus
/// the approver + resolver display names so the Figma "Past Decisions"
/// table can render in a single fetch.
///
/// The query is intentionally read-only: the underlying incident /
/// timeline state is never mutated here. Sort order is descending by
/// `decidedAtUtc` so the newest decisions surface at the top.
/// </summary>
public sealed record GetDecisionHistoryQuery(
    Guid ApproverId,
    int Skip,
    int Take) : IRequest<IReadOnlyList<DecisionHistoryRow>>;

public sealed class GetDecisionHistoryQueryHandler
    : IRequestHandler<GetDecisionHistoryQuery, IReadOnlyList<DecisionHistoryRow>>
{
    private readonly IIncidentRepository _repository;
    private readonly IDateTime _clock;

    public GetDecisionHistoryQueryHandler(
        IIncidentRepository repository,
        IDateTime clock)
    {
        _repository = repository;
        _clock = clock;
    }

    public async Task<IReadOnlyList<DecisionHistoryRow>> Handle(
        GetDecisionHistoryQuery request,
        CancellationToken cancellationToken)
    {
        var take = Math.Clamp(request.Take, 1, 200);
        var skip = Math.Max(0, request.Skip);

        // Source set: any incident where the approver authored at least
        // one approval / rejection / claim event. We pre-filter to
        // approver-scoped rows so the query never has to scan unrelated
        // timeline data.
        var rows = await _repository.GetDecisionHistoryAsync(
            request.ApproverId, skip, take, cancellationToken);

        // Caller-side enrichment — translate the wire enum back to the
        // display strings the Figma spec uses ("Approve" / "Reject" /
        // "Requested Info"). When the future Request-Info / Reassign
        // commands land they will reuse this same projection.
        return rows
            .Select(r => new DecisionHistoryRow(
                r.Reference,
                DecisionCode: r.EventType switch
                {
                    TimelineEventType.ApprovalApproved => "Approve",
                    TimelineEventType.ApprovalRejected => "Reject",
                    TimelineEventType.RequestInfoSent => "RequestedInfo",
                    TimelineEventType.IncidentEscalated => "Escalate",
                    _ => "Approve",
                },
                DecisionLabel: r.EventType switch
                {
                    TimelineEventType.ApprovalApproved => "Approved",
                    TimelineEventType.ApprovalRejected => "Rejected",
                    TimelineEventType.RequestInfoSent => "Requested Info",
                    TimelineEventType.IncidentEscalated => "Escalated",
                    _ => "Approved",
                },
                r.HandoffNote,
                r.RejectReason,
                r.Reason,
                r.ResolverId,
                r.ResolverName,
                r.ApproverId,
                r.ApproverName,
                r.DecidedAtUtc,
                r.CurrentStatus))
            .ToList();
    }
}

/// <summary>
/// Wire-projected DTO returned by the decisions endpoint and consumed
/// directly by the frontend ApproverDecisionsPage. Domain-level types
/// are kept narrow — only the columns the UI actually needs to render.
/// </summary>
public sealed record DecisionHistoryRow(
    string Reference,
    string DecisionCode,
    string DecisionLabel,
    string? HandoffNote,
    string? RejectReason,
    string? Reason,
    Guid? ResolverId,
    string? ResolverName,
    Guid ApproverId,
    string? ApproverName,
    DateTime DecidedAtUtc,
    IncidentStatus CurrentStatus);
