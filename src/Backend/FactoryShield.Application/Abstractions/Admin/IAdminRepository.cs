using FactoryShield.Domain.Entities;

namespace FactoryShield.Application.Abstractions.Admin;

/// <summary>
/// Persistence boundary for Admin entities (factories, lines, users, roles,
/// config audit). Application commands consume only this abstraction so the
/// domain stays free of EF Core concerns and dual-control writes commit
/// atomically with the audit row (PRD §10.4 / GOV-09).
/// </summary>
public interface IAdminRepository
{
    // --- Factories ---

    Task<Factory?> GetFactoryByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Factory>> ListFactoriesAsync(bool includeInactive, CancellationToken cancellationToken = default);
    Task AddFactoryAsync(Factory factory, CancellationToken cancellationToken = default);

    // --- Lines ---

    Task<Line?> GetLineByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Line>> ListLinesAsync(Guid? factoryId, bool includeInactive, CancellationToken cancellationToken = default);
    Task AddLineAsync(Line line, CancellationToken cancellationToken = default);

    // --- Users / Roles ---

    Task<AppUser?> GetUserByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<AppUser>> ListUsersAsync(int skip, int take, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Role>> ListRolesAsync(CancellationToken cancellationToken = default);
    Task AddUserAsync(AppUser user, CancellationToken cancellationToken = default);

    // --- Config audit (append-only) ---

    Task AddConfigAuditLogAsync(ConfigAuditLog entry, CancellationToken cancellationToken = default);

    // --- Commit ---

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}