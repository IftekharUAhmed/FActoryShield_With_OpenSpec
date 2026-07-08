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
        var byStatus = await _repository.CountByStatusAsync(cancellationToken);
        var bySeverity = await _repository.CountBySeverityAsync(cancellationToken);
        var bySlaStage = await _repository.CountBySlaStageAsync(cancellationToken);

        return new GovernanceCounters(
            ByStatus: FillEnum<IncidentStatus>(byStatus),
            BySeverity: FillEnum<Severity>(bySeverity),
            BySlaStage: FillEnum<SlaStage>(bySlaStage),
            TotalIncidents: byStatus.Values.Sum(),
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