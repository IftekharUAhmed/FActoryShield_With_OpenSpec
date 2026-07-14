using FactoryShield.Application.Common;
using FactoryShield.Application.Governance.Dtos;
using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Governance.Queries.GetCounters;

/// <summary>
/// Returns counters grouped by status, severity, and SLA stage for the
/// Governance dashboard (PRD GOV-03). Missing enum values are filled with zero
/// so the dashboard never renders blank cells.
/// </summary>
public sealed record GetCountersQuery : IRequest<GovernanceCounters>;

public sealed class GetCountersQueryHandler : IRequestHandler<GetCountersQuery, GovernanceCounters>
{
    private readonly Abstractions.Persistence.IIncidentRepository _repository;
    private readonly Abstractions.Persistence.IDateTime _clock;

    public GetCountersQueryHandler(
        Abstractions.Persistence.IIncidentRepository repository,
        Abstractions.Persistence.IDateTime clock)
    {
        _repository = repository;
        _clock = clock;
    }

    public async Task<GovernanceCounters> Handle(
        GetCountersQuery request,
        CancellationToken cancellationToken)
    {
        var byStatus = await _repository.CountByStatusAsync(cancellationToken)
                       ?? new Dictionary<IncidentStatus, int>();
        var bySeverity = await _repository.CountBySeverityAsync(cancellationToken)
                          ?? new Dictionary<Severity, int>();
        var bySlaStage = await _repository.CountBySlaStageAsync(cancellationToken)
                          ?? new Dictionary<SlaStage, int>();

        var total = byStatus.Values.Sum();

        // Defence-in-depth: surface a pre-computed closure rate so the
        // frontend never has to compute `resolved / total` itself. A zero total
        // means there is no closure rate to speak of (MathHelpers -> 0).
        var resolved = (byStatus.TryGetValue(IncidentStatus.Resolved, out var r1) ? r1 : 0)
                       + (byStatus.TryGetValue(IncidentStatus.Closed, out var r2) ? r2 : 0);
        var closureRate = MathHelpers.SafeDivide(resolved, total);

        // Strict "Open" — matches the operations-queue definition surfaced
        // by the Open Incidents KPI tile. Aligns counter tile + breakdown bar
        // + dashboard summary on the same scope, eliminating the prior
        // "0 Open but 64% Closure Rate" disconnect.
        var openStrict = (byStatus.TryGetValue(IncidentStatus.Submitted, out var os) ? os : 0)
                          + (byStatus.TryGetValue(IncidentStatus.Claimed, out var oc) ? oc : 0)
                          + (byStatus.TryGetValue(IncidentStatus.Assigned, out var oa) ? oa : 0)
                          + (byStatus.TryGetValue(IncidentStatus.InInvestigation, out var oi) ? oi : 0);

        return new GovernanceCounters(
            ByStatus: FillEnum<IncidentStatus>(byStatus),
            BySeverity: FillEnum<Severity>(bySeverity),
            BySlaStage: FillEnum<SlaStage>(bySlaStage),
            TotalIncidents: total,
            OpenIncidents: openStrict,
            ClosureRate: closureRate,
            GeneratedAtUtc: _clock.UtcNow);
    }

    private static IReadOnlyDictionary<TEnum, int> FillEnum<TEnum>(
        IReadOnlyDictionary<TEnum, int> source) where TEnum : struct, Enum
    {
        var result = new Dictionary<TEnum, int>();
        foreach (var value in Enum.GetValues<TEnum>())
        {
            result[value] = source.TryGetValue(value, out var count) ? count : 0;
        }
        return result;
    }
}