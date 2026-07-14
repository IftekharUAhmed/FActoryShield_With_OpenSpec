using FactoryShield.Application.Abstractions.Persistence;
using MediatR;

namespace FactoryShield.Application.Incidents.Queries;

/// <summary>
/// Cheap ownership probe for detail-endpoint RBAC (PRD §15.2). Returns true
/// when the incident exists AND was submitted by <see cref="SubmitterId"/>.
/// Used so a Reporter cannot read another Reporter's confidential report.
/// </summary>
public sealed record IsIncidentOwnedByQuery(string Reference, Guid SubmitterId)
    : IRequest<bool>;

public sealed class IsIncidentOwnedByQueryHandler
    : IRequestHandler<IsIncidentOwnedByQuery, bool>
{
    private readonly IIncidentRepository _repository;

    public IsIncidentOwnedByQueryHandler(IIncidentRepository repository) => _repository = repository;

    public async Task<bool> Handle(
        IsIncidentOwnedByQuery request,
        CancellationToken cancellationToken) =>
        await _repository.IsOwnedByAsync(request.Reference, request.SubmitterId, cancellationToken);
}
