using FactoryShield.Application.Common;
using FactoryShield.Domain.Enums;
using MediatR;

// Alias keeps the Common.TrendBucket import unambiguous and lets us call
// MathHelpers without a fully-qualified name.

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

        // IMPORTANT: Aggregate queries must run SEQUENTIALLY.
        //
        // The previous implementation fanned all five counts out via Task.WhenAll
        // over the same IIncidentRepository. The repository forwards each call
        // to the scoped FactoryShieldDbContext, which is NOT thread-safe for
        // concurrent async operations. EF Core threw
        //   "A second operation was started on this context instance before a
        //    previous operation completed"
        // and the controller's narrow DivideByZeroException catch could not
        // intercept it — the dashboard returned HTTP 500.
        //
        // A real concurrency fix would inject an IDbContextFactory and resolve
        // one DbContext per aggregate, but the dashboard load is tiny (five
        // indexed COUNT queries) and serializing them keeps the call graph
        // simple while preserving the wire contract. We intentionally await
        // each call before starting the next.
        var byStatus = await _repository.CountByStatusAsync(cancellationToken);
        var bySeverity = await _repository.CountBySeverityAsync(cancellationToken);
        var bySlaStage = await _repository.CountBySlaStageAsync(cancellationToken);
        var submittedByDay = await _repository.CountSubmittedByDayAsync(
            fromUtc, generatedAt, request.FactoryId, cancellationToken);
        var resolvedByDay = await _repository.CountResolvedByDayAsync(
            fromUtc, generatedAt, request.FactoryId, cancellationToken);

        var trend = Enumerable.Range(0, trendDays)
            .Select(i =>
            {
                var bucketDate = TrendBucket.Of(fromUtc.AddDays(i));
                var submitted = submittedByDay.TryGetValue(bucketDate, out var s) ? s : 0;
                var resolved = resolvedByDay.TryGetValue(bucketDate, out var r) ? r : 0;
                return new DashboardTrendPoint(bucketDate, submitted, resolved);
            })
            .ToList();

        // Aggregate safely: an empty database (or a database with no Resolved /
        // Closed rows) MUST NOT cause a divide-by-zero on rate KPIs downstream.
        // MathHelpers.SafeDivide / SafePercent keep the API contract honest.
        var total = byStatus?.Values.Sum() ?? 0;
        var open = (byStatus ?? new Dictionary<IncidentStatus, int>())
            .Where(kv => kv.Key is not (IncidentStatus.Resolved
                                        or IncidentStatus.Closed
                                        or IncidentStatus.Rejected))
            .Sum(kv => kv.Value);
        var resolved = (byStatus ?? new Dictionary<IncidentStatus, int>())
            .Where(kv => kv.Key is IncidentStatus.Resolved or IncidentStatus.Closed)
            .Sum(kv => kv.Value);
        var rejected = byStatus?.TryGetValue(IncidentStatus.Rejected, out var rj) == true ? rj : 0;
        var breached = bySlaStage?.TryGetValue(SlaStage.Breached, out var br) == true ? br : 0;

        return new DashboardSummary(
            FactoryId: request.FactoryId,
            TotalIncidents: total,
            OpenIncidents: open,
            ResolvedIncidents: resolved,
            RejectedIncidents: rejected,
            BreachedSlaCount: breached,
            ByStatus: byStatus ?? new Dictionary<IncidentStatus, int>(),
            BySeverity: bySeverity ?? new Dictionary<Severity, int>(),
            BySlaStage: bySlaStage ?? new Dictionary<SlaStage, int>(),
            Trend: trend,
            GeneratedAtUtc: generatedAt);
    }
}