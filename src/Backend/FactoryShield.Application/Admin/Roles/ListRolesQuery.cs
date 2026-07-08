using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Application.Admin.Dtos;
using MediatR;

namespace FactoryShield.Application.Admin.Roles;

public sealed record ListRolesQuery : IRequest<IReadOnlyList<RoleDto>>;

public sealed class ListRolesQueryHandler : IRequestHandler<ListRolesQuery, IReadOnlyList<RoleDto>>
{
    private readonly IAdminRepository _repository;

    public ListRolesQueryHandler(IAdminRepository repository) => _repository = repository;

    public async Task<IReadOnlyList<RoleDto>> Handle(ListRolesQuery request, CancellationToken cancellationToken)
    {
        var roles = await _repository.ListRolesAsync(cancellationToken);
        return roles.Select(r => new RoleDto(r.Id, r.Name.ToString(), r.Description)).ToList();
    }
}