namespace FactoryShield.Domain.Entities;

/// <summary>
/// Many-to-Many join entity between <see cref="AppUser"/> and <see cref="Role"/>.
/// Modeled as a first-class entity so it can carry assignment metadata
/// (e.g. grant scope, granted-at, granted-by) without leaking those concerns
/// into the principal entities.
/// </summary>
public sealed class UserRole
{
    public Guid Id { get; private init; }

    public Guid UserId { get; private init; }
    public AppUser User { get; private set; } = default!;

    public Guid RoleId { get; private init; }
    public Role Role { get; private set; } = default!;

    /// <summary>
    /// Optional scope identifier such as factory/department/line the grant applies to.
    /// Null means a global grant.
    /// </summary>
    public Guid? ScopeFactoryId { get; private set; }

    public DateTime GrantedAtUtc { get; private init; }

    private UserRole() { }

    public UserRole(AppUser user, Role role, Guid? scopeFactoryId = null)
    {
        ArgumentNullException.ThrowIfNull(user);
        ArgumentNullException.ThrowIfNull(role);

        Id = Guid.NewGuid();
        User = user;
        UserId = user.Id;
        Role = role;
        RoleId = role.Id;
        ScopeFactoryId = scopeFactoryId;
        GrantedAtUtc = DateTime.UtcNow;
    }
}
