using FactoryShield.Application.Common;
using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Incidents.Queries.GetDashboardSummary;

/// <summary>
/// Dashboard / analytics summary (PRD §7 MVP baseline, §13 reporting datasets).
/// Aggregates by status, severity, SLA stage, and a 30-day trend point series.
/// </summary>
public sealed record GetDashboardSummaryQuery(
    Guid? FactoryId,
    int TrendDays = 30) : IRequest<DashboardSummary>;

public sealed record DashboardSummary(
    Guid? FactoryId,
    int TotalIncidents,
    int OpenIncidents,
    int ResolvedIncidents,
    int RejectedIncidents,
    int BreachedSlaCount,
    IReadOnlyDictionary<IncidentStatus, int> ByStatus,
    IReadOnlyDictionary<Severity, int> BySeverity,
    IReadOnlyDictionary<SlaStage, int> BySlaStage,
    IReadOnlyList<DashboardTrendPoint> Trend,
    DateTime GeneratedAtUtc);

public sealed record DashboardTrendPoint(string DateBucket, int Submitted, int Resolved);

public sealed class GetDashboardSummaryQueryHandler
    : IRequestHandler<GetDashboardSummaryQuery, DashboardSummary>
{
    private readonly Abstractions.Persistence.IIncidentRepository _repository;
    private readonly Abstractions.Persistence.IDateTime _clock;

    public GetDashboardSummaryQueryHandler(
        Abstractions.Persistence.IIncidentRepository repository,
        Abstractions.Persistence.IDateTime clock)
    {
        _repository = repository;
        _clock = clock;
    }

    public async Task<DashboardSummary> Handle(
        GetDashboardSummaryQuery request,
        CancellationToken cancellationToken)
    {
        var trendDays = Math.Clamp(request.TrendDays, 1, 365);
        var generatedAt = _clock.UtcNow;
        var fromUtc = generatedAt.AddDays(-trendDays);

        // Independent aggregates — fan out so wall-time is the slowest read, not
        // the sum of all five.
        var byStatusTask = _repository.CountByStatusAsync(cancellationToken);
        var bySeverityTask = _repository.CountBySeverityAsync(cancellationToken);
        var bySlaStageTask = _repository.CountBySlaStageAsync(cancellationToken);
        var submittedByDayTask = _repository.CountSubmittedByDayAsync(
            fromUtc, generatedAt, request.FactoryId, cancellationToken);
        var resolvedByDayTask = _repository.CountResolvedByDayAsync(
            fromUtc, generatedAt, request.FactoryId, cancellationToken);

        await Task.WhenAll(
            byStatusTask, bySeverityTask, bySlaStageTask,
            submittedByDayTask, resolvedByDayTask);

        var byStatus = byStatusTask.Result;
        var bySeverity = bySeverityTask.Result;
        var bySlaStage = bySlaStageTask.Result;
        var submittedByDay = submittedByDayTask.Result;
        var resolvedByDay = resolvedByDayTask.Result;

        var trend = Enumerable.Range(0, trendDays)
            .Select(i =>
            {
                var bucketDate = TrendBucket.Of(fromUtc.AddDays(i));
                var submitted = submittedByDay.TryGetValue(bucketDate, out var s) ? s : 0;
                var resolved = resolvedByDay.TryGetValue(bucketDate, out var r) ? r : 0;
                return new DashboardTrendPoint(bucketDate, submitted, resolved);
            })
            .ToList();

        var total = byStatus.Values.Sum();
        var open = byStatus
            .Where(kv => kv.Key is not (IncidentStatus.Resolved
                                          or IncidentStatus.Closed
                                          or IncidentStatus.Rejected))
            .Sum(kv => kv.Value);
        var resolved = byStatus
            .Where(kv => kv.Key is IncidentStatus.Resolved or IncidentStatus.Closed)
            .Sum(kv => kv.Value);
        var rejected = byStatus.TryGetValue(IncidentStatus.Rejected, out var rj) ? rj : 0;
        var breached = bySlaStage.TryGetValue(SlaStage.Breached, out var br) ? br : 0;

        return new DashboardSummary(
            FactoryId: request.FactoryId,
            TotalIncidents: total,
            OpenIncidents: open,
            ResolvedIncidents: resolved,
            RejectedIncidents: rejected,
            BreachedSlaCount: breached,
            ByStatus: byStatus,
            BySeverity: bySeverity,
            BySlaStage: bySlaStage,
            Trend: trend,
            GeneratedAtUtc: generatedAt);
    }
}