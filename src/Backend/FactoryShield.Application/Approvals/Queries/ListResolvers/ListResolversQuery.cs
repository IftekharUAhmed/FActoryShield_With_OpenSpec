using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Approvals.Queries.ListResolvers;

/// <summary>
/// Lightweight directory of active Resolver users, surfaced in the Approver
/// "Approve &amp; assign" modal so Approvers do not have to type raw GUIDs.
/// PRD APR-05 — "Approval requires Resolver assignment"; the UI contract is a
/// worker-friendly dropdown where the human-readable label is the
/// <c>DisplayName</c> (falling back to <c>Username</c>) and the value submitted
/// to the backend is the underlying <c>Guid</c> via
/// <c>ApproveApprovalRequest.ResolverId</c>.
/// </summary>
public sealed record ListResolversQuery(int Skip, int Take) : IRequest<IReadOnlyList<ResolverSummaryDto>>;

public sealed class ListResolversQueryHandler
    : IRequestHandler<ListResolversQuery, IReadOnlyList<ResolverSummaryDto>>
{
    private readonly IAdminRepository _repository;

    public ListResolversQueryHandler(IAdminRepository repository) => _repository = repository;

    public async Task<IReadOnlyList<ResolverSummaryDto>> Handle(
        ListResolversQuery request,
        CancellationToken cancellationToken)
    {
        var take = Math.Clamp(request.Take, 1, 200);
        var skip = Math.Max(0, request.Skip);

        var users = await _repository.ListUsersAsync(skip, take, cancellationToken);

        return users
            .Where(u => u.IsActive && u.Roles.Any(ur => ur.Role.Name == RoleName.Resolver))
            .Select(u => new ResolverSummaryDto(
                u.Id,
                DisplayName: !string.IsNullOrWhiteSpace(u.DisplayName) ? u.DisplayName! : (u.Username ?? string.Empty),
                Username: u.Username ?? string.Empty,
                u.Email))
            .OrderBy(u => u.DisplayName, StringComparer.OrdinalIgnoreCase)
            .ThenBy(u => u.Username, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }
}

/// <summary>
/// Wire shape returned by <c>GET /api/v1/approvals/resolvers</c>. Kept narrow
/// on purpose — no roles, no flags — so the Approver UI only sees what it
/// needs to populate the picker. Real authn/role data is enforced by the
/// controller's <c>[Authorize]</c> attribute.
/// </summary>
public sealed record ResolverSummaryDto(
    Guid Id,
    string DisplayName,
    string Username,
    string? Email);