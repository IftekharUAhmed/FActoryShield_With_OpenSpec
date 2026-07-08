using FactoryShield.Domain.Enums;

namespace FactoryShield.Domain.Entities;

/// <summary>
/// RBAC role. A Role may be granted to many AppUsers via UserRole.
/// </summary>
public sealed class Role
{
    public Guid Id { get; private init; }

    /// <summary>
    /// Canonical role identifier (e.g. <see cref="RoleName.Approver"/>).
    /// </summary>
    public RoleName Name { get; private init; }

    /// <summary>
    /// Optional human-readable display name for UI surfaces.
    /// </summary>
    public string? DisplayName { get; private set; }

    /// <summary>
    /// Free-form description of role responsibility and scope.
    /// </summary>
    public string? Description { get; private set; }

    /// <summary>
    /// UTC timestamp when the role was provisioned.
    /// </summary>
    public DateTime CreatedAtUtc { get; private init; }

    // EF Core navigation — populated by infrastructure.
    private readonly List<UserRole> _userRoles = new();
    public IReadOnlyCollection<UserRole> UserRoles => _userRoles.AsReadOnly();

    private Role() { }

    public Role(RoleName name, string? displayName = null, string? description = null)
    {
        if (!Enum.IsDefined(typeof(RoleName), name))
            throw new ArgumentException($"Role name '{name}' is not a defined role.", nameof(name));

        Id = Guid.NewGuid();
        Name = name;
        DisplayName = displayName ?? name.ToString();
        Description = description;
        CreatedAtUtc = DateTime.UtcNow;
    }

    public void UpdateDisplayName(string? displayName) => DisplayName = displayName;
    public void UpdateDescription(string? description) => Description = description;
}
