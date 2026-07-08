using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Domain.Entities;
using FactoryShield.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace FactoryShield.Infrastructure.Repositories;

public sealed class UserRepository : IUserRepository
{
    private readonly FactoryShieldDbContext _db;

    public UserRepository(FactoryShieldDbContext db) => _db = db;

    public Task<AppUser?> GetByUsernameAsync(string username, CancellationToken ct = default) =>
        _db.Users
           .Include(u => u.Roles)
               .ThenInclude(ur => ur.Role)
           .FirstOrDefaultAsync(u => u.Username == username, ct);

    public Task<bool> ExistsByUsernameAsync(string username, CancellationToken ct = default) =>
        _db.Users.AsNoTracking().AnyAsync(u => u.Username == username, ct);

    public async Task AddAsync(AppUser user, CancellationToken ct = default) =>
        await _db.Users.AddAsync(user, ct);
}
