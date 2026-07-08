using FactoryShield.Application.Governance.Dtos;
using MediatR;

namespace FactoryShield.Application.Governance.Queries.GetIncidentTimeline;

/// <summary>
/// Returns the chronological audit timeline for an incident (PRD GOV-01).
/// </summary>
public sealed record GetIncidentTimelineQuery(string Reference)
    : IRequest<IReadOnlyList<TimelineEntry>?>;

public sealed class GetIncidentTimelineQueryHandler
    : IRequestHandler<GetIncidentTimelineQuery, IReadOnlyList<TimelineEntry>?>
{
    private readonly Abstractions.Persistence.IIncidentRepository _repository;

    public GetIncidentTimelineQueryHandler(Abstractions.Persistence.IIncidentRepository repository) =>
        _repository = repository;

    public async Task<IReadOnlyList<TimelineEntry>?> Handle(
        GetIncidentTimelineQuery request,
        CancellationToken cancellationToken)
    {
        var incident = await _repository.GetByReferenceAsync(request.Reference, cancellationToken);
        if (incident is null) return null;

        var events = await _repository.ListTimelineEventsAsync(incident.Id, cancellationToken);

        return events
            .Select(e => new TimelineEntry(
                e.Id,
                e.IncidentId,
                incident.Reference,
                e.EventType,
                e.ActorId,
                e.OccurredAtUtc,
                e.BeforeState,
                e.AfterState,
                e.RelatedEntityId,
                e.Summary))
            .ToList();
    }
}