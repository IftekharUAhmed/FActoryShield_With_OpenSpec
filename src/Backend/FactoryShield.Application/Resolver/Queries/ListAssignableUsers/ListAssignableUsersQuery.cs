using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Resolver.Queries.ListAssignableUsers;

/// <summary>
/// Worker-friendly CAPA owner directory for the Resolver's CAPA card create
/// form (PRD RES-05). Returns active users a Resolver is permitted to
/// nominate as the owner of a corrective action — i.e. other active
/// Resolvers plus active Administrators. The frontend presents the
/// <c>DisplayName</c> as the visible label and submits the underlying
/// <c>Guid</c> via <c>CreateCorrectiveActionRequest.OwnerId</c>.
/// </summary>
public sealed record ListAssignableUsersQuery(int Skip, int Take)
    : IRequest<IReadOnlyList<AssignableUserDto>>;

public sealed class ListAssignableUsersQueryHandler
    : IRequestHandler<ListAssignableUsersQuery, IReadOnlyList<AssignableUserDto>>
{
    private readonly IAdminRepository _repository;

    public ListAssignableUsersQueryHandler(IAdminRepository repository) => _repository = repository;

    public async Task<IReadOnlyList<AssignableUserDto>> Handle(
        ListAssignableUsersQuery request,
        CancellationToken cancellationToken)
    {
        var take = Math.Clamp(request.Take, 1, 200);
        var skip = Math.Max(0, request.Skip);

        // Pull a window of active users and project those holding a role that
        // can own a CAPA: Resolver or Administrator. Server enforces that the
        // resolved OwnerId is a real, active user; here we just narrow the
        // picker to keep the dropdown readable.
        const int window = 500;
        var users = await _repository.ListUsersAsync(0, window, cancellationToken);

        return users
            .Where(u => u.IsActive && u.Roles.Any(ur =>
                ur.Role.Name == RoleName.Resolver ||
                ur.Role.Name == RoleName.Administrator))
            .OrderBy(u => u.DisplayName ?? u.Username, StringComparer.OrdinalIgnoreCase)
            .ThenBy(u => u.Username, StringComparer.OrdinalIgnoreCase)
            .Skip(skip)
            .Take(take)
            .Select(u => new AssignableUserDto(
                u.Id,
                DisplayName: !string.IsNullOrWhiteSpace(u.DisplayName) ? u.DisplayName! : (u.Username ?? string.Empty),
                Username: u.Username ?? string.Empty))
            .ToList();
    }
}

/// <summary>
/// Wire shape returned by <c>GET /api/v1/resolver/assignable-users</c>. Kept
/// narrow — no email, no roles, no flags — so the CAPA owner picker only
/// sees what it needs to populate a worker-friendly dropdown. The actual
/// authorization that <c>CreateCorrectiveActionRequest.OwnerId</c> maps to a
/// real user is enforced inside <c>CreateCorrectiveActionCommandHandler</c>.
/// </summary>
public sealed record AssignableUserDto(
    Guid Id,
    string DisplayName,
    string Username);