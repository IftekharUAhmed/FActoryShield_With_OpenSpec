using FactoryShield.Domain.Entities;

namespace FactoryShield.Application.Abstractions.Persistence;

/// <summary>
/// Persistence boundary for user identity lookup. Demo-login currently uses this
/// only for read-by-username; production auth replaces this with an IdP integration.
/// </summary>
public interface IUserRepository
{
    Task<AppUser?> GetByUsernameAsync(string username, CancellationToken cancellationToken = default);

    Task<bool> ExistsByUsernameAsync(string username, CancellationToken cancellationToken = default);

    Task AddAsync(AppUser user, CancellationToken cancellationToken = default);
}
