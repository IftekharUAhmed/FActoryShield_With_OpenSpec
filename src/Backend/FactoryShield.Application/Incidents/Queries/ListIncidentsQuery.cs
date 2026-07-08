using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Incidents.Queries;

public sealed record ListIncidentsQuery(
    Guid? FactoryId,
    IncidentStatus? Status,
    int Skip,
    int Take) : IRequest<IReadOnlyList<Dtos.IncidentSummary>>;

public sealed record GetIncidentByReferenceQuery(string Reference)
    : IRequest<Dtos.IncidentSummary?>;
