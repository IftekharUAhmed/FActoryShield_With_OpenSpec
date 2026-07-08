using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Application.Admin.Dtos;
using MediatR;

namespace FactoryShield.Application.Admin.Users;

public sealed record ListUsersQuery(int Skip, int Take) : IRequest<IReadOnlyList<UserSummaryDto>>;

public sealed class ListUsersQueryHandler : IRequestHandler<ListUsersQuery, IReadOnlyList<UserSummaryDto>>
{
    private readonly IAdminRepository _repository;

    public ListUsersQueryHandler(IAdminRepository repository) => _repository = repository;

    public async Task<IReadOnlyList<UserSummaryDto>> Handle(ListUsersQuery request, CancellationToken cancellationToken)
    {
        var take = Math.Clamp(request.Take, 1, 200);
        var skip = Math.Max(0, request.Skip);

        var users = await _repository.ListUsersAsync(skip, take, cancellationToken);

        return users
            .Select(u => new UserSummaryDto(
                u.Id,
                u.Username,
                u.Email,
                u.DisplayName,
                u.IsActive,
                u.Roles.Select(ur => ur.Role.Name.ToString()).Distinct().ToArray()))
            .ToList();
    }
}