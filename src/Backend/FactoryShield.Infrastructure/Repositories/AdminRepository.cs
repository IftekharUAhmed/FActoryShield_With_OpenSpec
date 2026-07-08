using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Domain.Entities;
using FactoryShield.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace FactoryShield.Infrastructure.Repositories;

public sealed class AdminRepository : IAdminRepository
{
    private readonly FactoryShieldDbContext _db;

    public AdminRepository(FactoryShieldDbContext db) => _db = db;

    public Task<Factory?> GetFactoryByIdAsync(Guid id, CancellationToken ct = default) =>
        _db.Factories.FirstOrDefaultAsync(f => f.Id == id, ct);

    public async Task<IReadOnlyList<Factory>> ListFactoriesAsync(bool includeInactive, CancellationToken ct = default) =>
        await _db.Factories
            .AsNoTracking()
            .Where(f => includeInactive || f.IsActive)
            .OrderBy(f => f.Code)
            .ToListAsync(ct);

    public async Task AddFactoryAsync(Factory factory, CancellationToken ct = default) =>
        await _db.Factories.AddAsync(factory, ct);

    public Task<Line?> GetLineByIdAsync(Guid id, CancellationToken ct = default) =>
        _db.Lines.FirstOrDefaultAsync(l => l.Id == id, ct);

    public async Task<IReadOnlyList<Line>> ListLinesAsync(Guid? factoryId, bool includeInactive, CancellationToken ct = default)
    {
        var query = _db.Lines.AsNoTracking().AsQueryable();
        if (factoryId.HasValue) query = query.Where(l => l.FactoryId == factoryId.Value);
        if (!includeInactive) query = query.Where(l => l.IsActive);
        return await query.OrderBy(l => l.FactoryId).ThenBy(l => l.Code).ToListAsync(ct);
    }

    public async Task AddLineAsync(Line line, CancellationToken ct = default) =>
        await _db.Lines.AddAsync(line, ct);

    public Task<AppUser?> GetUserByIdAsync(Guid id, CancellationToken ct = default) =>
        _db.Users
           .Include(u => u.Roles)
                .ThenInclude(ur => ur.Role)
           .FirstOrDefaultAsync(u => u.Id == id, ct);

    public async Task<IReadOnlyList<AppUser>> ListUsersAsync(int skip, int take, CancellationToken ct = default) =>
        await _db.Users
            .AsNoTracking()
            .Include(u => u.Roles)
                .ThenInclude(ur => ur.Role)
            .OrderBy(u => u.Username)
            .Skip(skip)
            .Take(take)
            .ToListAsync(ct);

    public async Task<IReadOnlyList<Role>> ListRolesAsync(CancellationToken ct = default) =>
        await _db.Roles.AsNoTracking().OrderBy(r => r.Name).ToListAsync(ct);

    public async Task AddUserAsync(AppUser user, CancellationToken ct = default) =>
        await _db.Users.AddAsync(user, ct);

    public async Task AddConfigAuditLogAsync(ConfigAuditLog entry, CancellationToken ct = default) =>
        await _db.ConfigAuditLogs.AddAsync(entry, ct);

    public Task<int> SaveChangesAsync(CancellationToken ct = default) => _db.SaveChangesAsync(ct);
}