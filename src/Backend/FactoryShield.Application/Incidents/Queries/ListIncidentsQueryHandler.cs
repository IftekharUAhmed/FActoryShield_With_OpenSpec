using FactoryShield.Application.Abstractions.Persistence;
using MediatR;

namespace FactoryShield.Application.Incidents.Queries;

public sealed class ListIncidentsQueryHandler
    : IRequestHandler<ListIncidentsQuery, IReadOnlyList<Dtos.IncidentSummary>>
{
    private readonly IIncidentRepository _repository;

    public ListIncidentsQueryHandler(IIncidentRepository repository) => _repository = repository;

    public async Task<IReadOnlyList<Dtos.IncidentSummary>> Handle(
        ListIncidentsQuery request,
        CancellationToken cancellationToken)
    {
        var take = Math.Clamp(request.Take, 1, 200);
        var skip = Math.Max(0, request.Skip);

        // Reporter-safe path: a non-empty SubmittedByUserId restricts the result
        // set to incidents submitted by that user only (server-side RBAC — the
        // client cannot widen this scope from the browser).
        IReadOnlyList<Domain.Entities.Incident> incidents = request.SubmittedByUserId.HasValue
            ? await _repository.ListBySubmitterAsync(
                request.SubmittedByUserId.Value,
                request.Status,
                skip,
                take,
                cancellationToken)
            : await _repository.ListAsync(
                request.FactoryId,
                request.Status,
                skip,
                take,
                cancellationToken);

        return incidents
            .Select(i => new Dtos.IncidentSummary(
                i.Id,
                i.Reference,
                i.Category,
                i.Severity,
                i.Status,
                i.FactoryId,
                i.Description,
                i.ObservedAtUtc,
                i.SubmittedAtUtc,
                i.IsConfidential))
            .ToList();
    }
}

public sealed class GetIncidentByReferenceQueryHandler
    : IRequestHandler<GetIncidentByReferenceQuery, Dtos.IncidentSummary?>
{
    private readonly IIncidentRepository _repository;

    public GetIncidentByReferenceQueryHandler(IIncidentRepository repository) => _repository = repository;

    public async Task<Dtos.IncidentSummary?> Handle(
        GetIncidentByReferenceQuery request,
        CancellationToken cancellationToken)
    {
        var incident = await _repository.GetByReferenceAsync(request.Reference, cancellationToken);
        if (incident is null) return null;

        return new Dtos.IncidentSummary(
            incident.Id,
            incident.Reference,
            incident.Category,
            incident.Severity,
            incident.Status,
            incident.FactoryId,
            incident.Description,
            incident.ObservedAtUtc,
            incident.SubmittedAtUtc,
            incident.IsConfidential);
    }
}
